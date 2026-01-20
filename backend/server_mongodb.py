from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class AITool(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    description: str
    risk_score: int = 0
    risk_level: str = "Not Assessed"
    status: str = "Active"
    detected_date: str
    last_used: str
    users_count: int = 0
    department: str
    compliance_status: str = "Pending"
    notes: str = ""
    ai_assessment: Optional[str] = None

class AIToolCreate(BaseModel):
    name: str
    category: str
    description: str
    department: str
    detected_date: Optional[str] = None
    last_used: Optional[str] = None
    users_count: int = 0

class Policy(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    rules: List[str]
    created_date: str
    status: str = "Active"
    assigned_tools: int = 0

class PolicyCreate(BaseModel):
    title: str
    description: str
    rules: List[str]

class Report(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tool_name: str
    category: str
    reporter: str
    department: str
    description: str
    status: str = "Pending Review"
    submitted_date: str

class ReportCreate(BaseModel):
    tool_name: str
    category: str
    reporter: str
    department: str
    description: str

class Activity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str
    description: str
    timestamp: str
    severity: str

class Employee(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    department: str
    status: str = "Active"
    last_seen: Optional[str] = None
    machine_id: str
    registered_date: str

class EmployeeRegister(BaseModel):
    name: str
    email: str
    department: str
    machine_id: str

class EmployeeActivity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    tool_name: str
    category: str
    duration_seconds: int = 0
    timestamp: str
    url: Optional[str] = None
    window_title: Optional[str] = None

class EmployeeActivityCreate(BaseModel):
    tool_name: str
    category: str
    duration_seconds: int = 0
    url: Optional[str] = None
    window_title: Optional[str] = None

class RiskAssessmentRequest(BaseModel):
    tool_name: str
    category: str
    description: str

# ============ ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "Shadow AI Governance Platform API"}

@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    tools_count = await db.ai_tools.count_documents({})
    reports_count = await db.reports.count_documents({})
    policies_count = await db.policies.count_documents({})
    critical_tools = await db.ai_tools.count_documents({"risk_level": "Critical"})
    high_tools = await db.ai_tools.count_documents({"risk_level": "High"})
    
    return {
        "total_tools": tools_count,
        "total_reports": reports_count,
        "total_policies": policies_count,
        "critical_risks": critical_tools,
        "high_risks": high_tools,
        "compliance_rate": 78 if tools_count > 0 else 0
    }

@api_router.get("/tools", response_model=List[AITool])
async def get_tools():
    tools = await db.ai_tools.find({}, {"_id": 0}).to_list(1000)
    return tools

@api_router.get("/tools/{tool_id}", response_model=AITool)
async def get_tool(tool_id: str):
    tool = await db.ai_tools.find_one({"id": tool_id}, {"_id": 0})
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")
    return tool

@api_router.post("/tools", response_model=AITool)
async def create_tool(input: AIToolCreate):
    tool_dict = input.model_dump()
    if not tool_dict.get("detected_date"):
        tool_dict["detected_date"] = datetime.now(timezone.utc).isoformat()
    if not tool_dict.get("last_used"):
        tool_dict["last_used"] = datetime.now(timezone.utc).isoformat()
    
    tool = AITool(**tool_dict)
    doc = tool.model_dump()
    await db.ai_tools.insert_one(doc)
    
    activity = Activity(
        type="tool_detected",
        description=f"New AI tool detected: {tool.name}",
        timestamp=datetime.now(timezone.utc).isoformat(),
        severity="info"
    )
    await db.activities.insert_one(activity.model_dump())
    
    return tool

@api_router.post("/tools/{tool_id}/assess-risk")
async def assess_tool_risk(tool_id: str, request: RiskAssessmentRequest):
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"risk-assessment-{tool_id}",
            system_message="You are a cybersecurity and compliance expert. Assess AI tools for risks related to data privacy, security, compliance, and shadow IT concerns. Provide a risk score (0-100) and detailed assessment."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze this AI tool for security and compliance risks:

Tool Name: {request.tool_name}
Category: {request.category}
Description: {request.description}

Provide:
1. Risk Score (0-100)
2. Risk Level (Critical/High/Medium/Low)
3. Key concerns and recommendations

Format: SCORE: [number] | LEVEL: [level] | ASSESSMENT: [detailed analysis]"""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        risk_score = 50
        risk_level = "Medium"
        assessment = response
        
        if "SCORE:" in response:
            try:
                score_part = response.split("SCORE:")[1].split("|")[0].strip()
                risk_score = int(score_part)
                
                if "LEVEL:" in response:
                    level_part = response.split("LEVEL:")[1].split("|")[0].strip()
                    risk_level = level_part
                    
                if "ASSESSMENT:" in response:
                    assessment = response.split("ASSESSMENT:")[1].strip()
            except:
                pass
        
        await db.ai_tools.update_one(
            {"id": tool_id},
            {"$set": {
                "risk_score": risk_score,
                "risk_level": risk_level,
                "ai_assessment": assessment
            }}
        )
        
        activity = Activity(
            type="risk_assessed",
            description=f"AI risk assessment completed for {request.tool_name}: {risk_level}",
            timestamp=datetime.now(timezone.utc).isoformat(),
            severity="warning" if risk_level in ["Critical", "High"] else "info"
        )
        await db.activities.insert_one(activity.model_dump())
        
        return {
            "risk_score": risk_score,
            "risk_level": risk_level,
            "assessment": assessment
        }
    except Exception as e:
        logging.error(f"Risk assessment error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Assessment failed: {str(e)}")

@api_router.get("/policies", response_model=List[Policy])
async def get_policies():
    policies = await db.policies.find({}, {"_id": 0}).to_list(1000)
    return policies

@api_router.post("/policies", response_model=Policy)
async def create_policy(input: PolicyCreate):
    policy = Policy(
        **input.model_dump(),
        created_date=datetime.now(timezone.utc).isoformat()
    )
    doc = policy.model_dump()
    await db.policies.insert_one(doc)
    
    activity = Activity(
        type="policy_created",
        description=f"New policy created: {policy.title}",
        timestamp=datetime.now(timezone.utc).isoformat(),
        severity="info"
    )
    await db.activities.insert_one(activity.model_dump())
    
    return policy

@api_router.get("/reports", response_model=List[Report])
async def get_reports():
    reports = await db.reports.find({}, {"_id": 0}).to_list(1000)
    return reports

@api_router.post("/reports", response_model=Report)
async def create_report(input: ReportCreate):
    report = Report(
        **input.model_dump(),
        submitted_date=datetime.now(timezone.utc).isoformat()
    )
    doc = report.model_dump()
    await db.reports.insert_one(doc)
    
    activity = Activity(
        type="report_submitted",
        description=f"Shadow AI report submitted: {report.tool_name}",
        timestamp=datetime.now(timezone.utc).isoformat(),
        severity="warning"
    )
    await db.activities.insert_one(activity.model_dump())
    
    return report

@api_router.get("/activities", response_model=List[Activity])
async def get_activities():
    activities = await db.activities.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return activities

# ============ EMPLOYEE MONITORING ENDPOINTS ============

@api_router.post("/employees/register", response_model=Employee)
async def register_employee(input: EmployeeRegister):
    existing = await db.employees.find_one({"email": input.email}, {"_id": 0})
    
    if existing:
        await db.employees.update_one(
            {"email": input.email},
            {"$set": {
                "last_seen": datetime.now(timezone.utc).isoformat(),
                "status": "Active",
                "machine_id": input.machine_id
            }}
        )
        updated = await db.employees.find_one({"email": input.email}, {"_id": 0})
        return Employee(**updated)
    
    employee = Employee(
        **input.model_dump(),
        registered_date=datetime.now(timezone.utc).isoformat(),
        last_seen=datetime.now(timezone.utc).isoformat()
    )
    await db.employees.insert_one(employee.model_dump())
    
    return employee

@api_router.post("/employees/{employee_id}/heartbeat")
async def employee_heartbeat(employee_id: str):
    result = await db.employees.update_one(
        {"id": employee_id},
        {"$set": {
            "last_seen": datetime.now(timezone.utc).isoformat(),
            "status": "Active"
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    return {"status": "ok"}

@api_router.post("/employees/{employee_id}/activity")
async def log_employee_activity(employee_id: str, input: EmployeeActivityCreate):
    employee = await db.employees.find_one({"id": employee_id})
    
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    activity = EmployeeActivity(
        employee_id=employee_id,
        **input.model_dump(),
        timestamp=datetime.now(timezone.utc).isoformat()
    )
    await db.employee_activities.insert_one(activity.model_dump())
    
    await db.employees.update_one(
        {"id": employee_id},
        {"$set": {"last_seen": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "logged", "activity_id": activity.id}

@api_router.get("/employees", response_model=List[Employee])
async def get_employees():
    employees = await db.employees.find({}, {"_id": 0}).to_list(1000)
    return employees

@api_router.get("/employees/{employee_id}/activities", response_model=List[EmployeeActivity])
async def get_employee_activities(employee_id: str, limit: int = 100):
    activities = await db.employee_activities.find(
        {"employee_id": employee_id}, 
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    return activities

@api_router.get("/employees/{employee_id}/stats")
async def get_employee_stats(employee_id: str):
    employee = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    activities = await db.employee_activities.find(
        {"employee_id": employee_id},
        {"_id": 0}
    ).to_list(10000)
    
    total_activities = len(activities)
    total_time = sum(act.get("duration_seconds", 0) for act in activities)
    
    tools_used = {}
    for act in activities:
        tool_name = act.get("tool_name")
        tools_used[tool_name] = tools_used.get(tool_name, 0) + 1
    
    return {
        "employee": employee,
        "total_activities": total_activities,
        "total_time_seconds": total_time,
        "total_time_hours": round(total_time / 3600, 2),
        "tools_used": tools_used,
        "most_used_tool": max(tools_used.items(), key=lambda x: x[1])[0] if tools_used else None
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
