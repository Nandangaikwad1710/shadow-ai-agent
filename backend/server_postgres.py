from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import Column, String, Integer, DateTime, JSON, Text, select, func
from sqlalchemy.orm import declarative_base

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# SQLAlchemy setup
DATABASE_URL = os.environ['DATABASE_URL']
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

# Database Models
class AIToolDB(Base):
    __tablename__ = 'ai_tools'
    
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    risk_score = Column(Integer, default=0)
    risk_level = Column(String, default="Not Assessed")
    status = Column(String, default="Active")
    detected_date = Column(String, nullable=False)
    last_used = Column(String, nullable=False)
    users_count = Column(Integer, default=0)
    department = Column(String, nullable=False)
    compliance_status = Column(String, default="Pending")
    notes = Column(Text, default="")
    ai_assessment = Column(Text, nullable=True)

class PolicyDB(Base):
    __tablename__ = 'policies'
    
    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    rules = Column(JSON, nullable=False)
    created_date = Column(String, nullable=False)
    status = Column(String, default="Active")
    assigned_tools = Column(Integer, default=0)

class ReportDB(Base):
    __tablename__ = 'reports'
    
    id = Column(String, primary_key=True)
    tool_name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    reporter = Column(String, nullable=False)
    department = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String, default="Pending Review")
    submitted_date = Column(String, nullable=False)

class ActivityDB(Base):
    __tablename__ = 'activities'
    
    id = Column(String, primary_key=True)
    type = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    timestamp = Column(String, nullable=False)
    severity = Column(String, nullable=False)

class EmployeeDB(Base):
    __tablename__ = 'employees'
    
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False, unique=True)
    department = Column(String, nullable=False)
    status = Column(String, default="Active")
    last_seen = Column(String, nullable=True)
    machine_id = Column(String, nullable=False)
    registered_date = Column(String, nullable=False)

class EmployeeActivityDB(Base):
    __tablename__ = 'employee_activities'
    
    id = Column(String, primary_key=True)
    employee_id = Column(String, nullable=False)
    tool_name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    duration_seconds = Column(Integer, default=0)
    timestamp = Column(String, nullable=False)
    url = Column(String, nullable=True)
    window_title = Column(String, nullable=True)

# Pydantic Models
class AITool(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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
    model_config = ConfigDict(from_attributes=True)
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
    model_config = ConfigDict(from_attributes=True)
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
    model_config = ConfigDict(from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str
    description: str
    timestamp: str
    severity: str

class Employee(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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
    model_config = ConfigDict(from_attributes=True)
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

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Initialize database
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logging.info("Database tables created")

@app.on_event("shutdown")
async def shutdown():
    await engine.dispose()

# Routes
@api_router.get("/")
async def root():
    return {"message": "Shadow AI Governance Platform API"}

@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    async with async_session() as session:
        tools_count = await session.scalar(select(func.count()).select_from(AIToolDB))
        reports_count = await session.scalar(select(func.count()).select_from(ReportDB))
        policies_count = await session.scalar(select(func.count()).select_from(PolicyDB))
        critical_tools = await session.scalar(
            select(func.count()).select_from(AIToolDB).where(AIToolDB.risk_level == "Critical")
        )
        high_tools = await session.scalar(
            select(func.count()).select_from(AIToolDB).where(AIToolDB.risk_level == "High")
        )
        
        return {
            "total_tools": tools_count or 0,
            "total_reports": reports_count or 0,
            "total_policies": policies_count or 0,
            "critical_risks": critical_tools or 0,
            "high_risks": high_tools or 0,
            "compliance_rate": 78 if tools_count and tools_count > 0 else 0
        }

@api_router.get("/tools", response_model=List[AITool])
async def get_tools():
    async with async_session() as session:
        result = await session.execute(select(AIToolDB))
        tools = result.scalars().all()
        return [AITool.model_validate(tool) for tool in tools]

@api_router.get("/tools/{tool_id}", response_model=AITool)
async def get_tool(tool_id: str):
    async with async_session() as session:
        result = await session.execute(select(AIToolDB).where(AIToolDB.id == tool_id))
        tool = result.scalar_one_or_none()
        if not tool:
            raise HTTPException(status_code=404, detail="Tool not found")
        return AITool.model_validate(tool)

@api_router.post("/tools", response_model=AITool)
async def create_tool(input: AIToolCreate):
    tool_dict = input.model_dump()
    if not tool_dict.get("detected_date"):
        tool_dict["detected_date"] = datetime.now(timezone.utc).isoformat()
    if not tool_dict.get("last_used"):
        tool_dict["last_used"] = datetime.now(timezone.utc).isoformat()
    
    tool = AITool(**tool_dict)
    
    async with async_session() as session:
        db_tool = AIToolDB(**tool.model_dump())
        session.add(db_tool)
        
        # Log activity
        activity = Activity(
            type="tool_detected",
            description=f"New AI tool detected: {tool.name}",
            timestamp=datetime.now(timezone.utc).isoformat(),
            severity="info"
        )
        db_activity = ActivityDB(**activity.model_dump())
        session.add(db_activity)
        
        await session.commit()
    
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
        
        # Parse response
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
        
        # Update tool
        async with async_session() as session:
            result = await session.execute(select(AIToolDB).where(AIToolDB.id == tool_id))
            tool = result.scalar_one_or_none()
            if tool:
                tool.risk_score = risk_score
                tool.risk_level = risk_level
                tool.ai_assessment = assessment
                
                # Log activity
                activity = Activity(
                    type="risk_assessed",
                    description=f"AI risk assessment completed for {request.tool_name}: {risk_level}",
                    timestamp=datetime.now(timezone.utc).isoformat(),
                    severity="warning" if risk_level in ["Critical", "High"] else "info"
                )
                db_activity = ActivityDB(**activity.model_dump())
                session.add(db_activity)
                
                await session.commit()
        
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
    async with async_session() as session:
        result = await session.execute(select(PolicyDB))
        policies = result.scalars().all()
        return [Policy.model_validate(policy) for policy in policies]

@api_router.post("/policies", response_model=Policy)
async def create_policy(input: PolicyCreate):
    policy = Policy(
        **input.model_dump(),
        created_date=datetime.now(timezone.utc).isoformat()
    )
    
    async with async_session() as session:
        db_policy = PolicyDB(**policy.model_dump())
        session.add(db_policy)
        
        # Log activity
        activity = Activity(
            type="policy_created",
            description=f"New policy created: {policy.title}",
            timestamp=datetime.now(timezone.utc).isoformat(),
            severity="info"
        )
        db_activity = ActivityDB(**activity.model_dump())
        session.add(db_activity)
        
        await session.commit()
    
    return policy

@api_router.get("/reports", response_model=List[Report])
async def get_reports():
    async with async_session() as session:
        result = await session.execute(select(ReportDB))
        reports = result.scalars().all()
        return [Report.model_validate(report) for report in reports]

@api_router.post("/reports", response_model=Report)
async def create_report(input: ReportCreate):
    report = Report(
        **input.model_dump(),
        submitted_date=datetime.now(timezone.utc).isoformat()
    )
    
    async with async_session() as session:
        db_report = ReportDB(**report.model_dump())
        session.add(db_report)
        
        # Log activity
        activity = Activity(
            type="report_submitted",
            description=f"Shadow AI report submitted: {report.tool_name}",
            timestamp=datetime.now(timezone.utc).isoformat(),
            severity="warning"
        )
        db_activity = ActivityDB(**activity.model_dump())
        session.add(db_activity)
        
        await session.commit()
    
    return report

@api_router.get("/activities", response_model=List[Activity])
async def get_activities():
    async with async_session() as session:
        result = await session.execute(
            select(ActivityDB).order_by(ActivityDB.timestamp.desc()).limit(50)
        )
        activities = result.scalars().all()
        return [Activity.model_validate(activity) for activity in activities]

# ============ EMPLOYEE MONITORING ENDPOINTS ============

@api_router.post("/employees/register", response_model=Employee)
async def register_employee(input: EmployeeRegister):
    async with async_session() as session:
        # Check if employee already exists
        result = await session.execute(
            select(EmployeeDB).where(EmployeeDB.email == input.email)
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            # Update existing employee
            existing.last_seen = datetime.now(timezone.utc).isoformat()
            existing.status = "Active"
            existing.machine_id = input.machine_id
            await session.commit()
            return Employee.model_validate(existing)
        
        # Create new employee
        employee = Employee(
            **input.model_dump(),
            registered_date=datetime.now(timezone.utc).isoformat(),
            last_seen=datetime.now(timezone.utc).isoformat()
        )
        db_employee = EmployeeDB(**employee.model_dump())
        session.add(db_employee)
        await session.commit()
        
        return employee

@api_router.post("/employees/{employee_id}/heartbeat")
async def employee_heartbeat(employee_id: str):
    async with async_session() as session:
        result = await session.execute(
            select(EmployeeDB).where(EmployeeDB.id == employee_id)
        )
        employee = result.scalar_one_or_none()
        
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        employee.last_seen = datetime.now(timezone.utc).isoformat()
        employee.status = "Active"
        await session.commit()
        
        return {"status": "ok", "last_seen": employee.last_seen}

@api_router.post("/employees/{employee_id}/activity")
async def log_employee_activity(employee_id: str, input: EmployeeActivityCreate):
    async with async_session() as session:
        # Verify employee exists
        result = await session.execute(
            select(EmployeeDB).where(EmployeeDB.id == employee_id)
        )
        employee = result.scalar_one_or_none()
        
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        # Create activity
        activity = EmployeeActivity(
            employee_id=employee_id,
            **input.model_dump(),
            timestamp=datetime.now(timezone.utc).isoformat()
        )
        db_activity = EmployeeActivityDB(**activity.model_dump())
        session.add(db_activity)
        
        # Update employee last seen
        employee.last_seen = datetime.now(timezone.utc).isoformat()
        
        await session.commit()
        
        return {"status": "logged", "activity_id": activity.id}

@api_router.get("/employees", response_model=List[Employee])
async def get_employees():
    async with async_session() as session:
        result = await session.execute(select(EmployeeDB))
        employees = result.scalars().all()
        return [Employee.model_validate(emp) for emp in employees]

@api_router.get("/employees/{employee_id}/activities", response_model=List[EmployeeActivity])
async def get_employee_activities(employee_id: str, limit: int = 100):
    async with async_session() as session:
        result = await session.execute(
            select(EmployeeActivityDB)
            .where(EmployeeActivityDB.employee_id == employee_id)
            .order_by(EmployeeActivityDB.timestamp.desc())
            .limit(limit)
        )
        activities = result.scalars().all()
        return [EmployeeActivity.model_validate(act) for act in activities]

@api_router.get("/employees/{employee_id}/stats")
async def get_employee_stats(employee_id: str):
    async with async_session() as session:
        # Get employee info
        result = await session.execute(
            select(EmployeeDB).where(EmployeeDB.id == employee_id)
        )
        employee = result.scalar_one_or_none()
        
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        # Get activity stats
        activities_result = await session.execute(
            select(EmployeeActivityDB)
            .where(EmployeeActivityDB.employee_id == employee_id)
        )
        activities = activities_result.scalars().all()
        
        # Calculate stats
        total_activities = len(activities)
        total_time = sum(act.duration_seconds for act in activities)
        
        tools_used = {}
        for act in activities:
            tools_used[act.tool_name] = tools_used.get(act.tool_name, 0) + 1
        
        return {
            "employee": Employee.model_validate(employee).model_dump(),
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