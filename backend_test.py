import requests
import sys
import json
from datetime import datetime

class ShadowAIGovernanceAPITester:
    def __init__(self, base_url="https://shadow-governance.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, description=""):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            
            result = {
                "test_name": name,
                "endpoint": endpoint,
                "method": method,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_data": None,
                "error": None
            }

            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    result["response_data"] = response.json()
                    if isinstance(result["response_data"], dict) and len(str(result["response_data"])) < 500:
                        print(f"   Response: {result['response_data']}")
                    elif isinstance(result["response_data"], list):
                        print(f"   Response: List with {len(result['response_data'])} items")
                except:
                    result["response_data"] = response.text[:200] if response.text else "No response body"
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    result["error"] = error_data
                    print(f"   Error: {error_data}")
                except:
                    result["error"] = response.text[:200] if response.text else "No error details"
                    print(f"   Error: {result['error']}")

            self.test_results.append(result)
            return success, result.get("response_data", {})

        except Exception as e:
            print(f"❌ Failed - Exception: {str(e)}")
            result = {
                "test_name": name,
                "endpoint": endpoint,
                "method": method,
                "expected_status": expected_status,
                "actual_status": "Exception",
                "success": False,
                "response_data": None,
                "error": str(e)
            }
            self.test_results.append(result)
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200,
            description="Check if API is accessible"
        )

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        return self.run_test(
            "Dashboard Statistics",
            "GET",
            "dashboard/stats",
            200,
            description="Get dashboard metrics and statistics"
        )

    def test_get_tools(self):
        """Test get all tools endpoint"""
        return self.run_test(
            "Get All AI Tools",
            "GET",
            "tools",
            200,
            description="Retrieve all AI tools in inventory"
        )

    def test_create_tool(self):
        """Test creating a new AI tool"""
        test_tool = {
            "name": f"Test Tool {datetime.now().strftime('%H%M%S')}",
            "category": "Test Category",
            "description": "This is a test AI tool for API testing",
            "department": "IT Testing",
            "users_count": 5
        }
        
        success, response = self.run_test(
            "Create AI Tool",
            "POST",
            "tools",
            200,
            data=test_tool,
            description="Create a new AI tool in inventory"
        )
        
        if success and response:
            return success, response.get('id')
        return success, None

    def test_get_tool_by_id(self, tool_id):
        """Test getting a specific tool by ID"""
        if not tool_id:
            print("⚠️  Skipping get tool by ID test - no tool ID available")
            return False, {}
            
        return self.run_test(
            "Get Tool by ID",
            "GET",
            f"tools/{tool_id}",
            200,
            description=f"Retrieve specific tool with ID: {tool_id}"
        )

    def test_assess_risk(self, tool_id):
        """Test AI-powered risk assessment"""
        if not tool_id:
            print("⚠️  Skipping risk assessment test - no tool ID available")
            return False, {}
            
        risk_data = {
            "tool_name": "Test Tool for Risk Assessment",
            "category": "Test Category",
            "description": "This is a test tool for AI risk assessment using OpenAI GPT-5.2"
        }
        
        return self.run_test(
            "AI Risk Assessment",
            "POST",
            f"tools/{tool_id}/assess-risk",
            200,
            data=risk_data,
            description="Test AI-powered risk assessment with OpenAI GPT-5.2"
        )

    def test_get_policies(self):
        """Test get all policies endpoint"""
        return self.run_test(
            "Get All Policies",
            "GET",
            "policies",
            200,
            description="Retrieve all governance policies"
        )

    def test_create_policy(self):
        """Test creating a new policy"""
        test_policy = {
            "title": f"Test Policy {datetime.now().strftime('%H%M%S')}",
            "description": "This is a test governance policy for API testing",
            "rules": [
                "All AI tools must be approved before use",
                "Data privacy must be maintained",
                "Regular security assessments required"
            ]
        }
        
        return self.run_test(
            "Create Policy",
            "POST",
            "policies",
            200,
            data=test_policy,
            description="Create a new governance policy"
        )

    def test_get_reports(self):
        """Test get all reports endpoint"""
        return self.run_test(
            "Get All Reports",
            "GET",
            "reports",
            200,
            description="Retrieve all shadow AI reports"
        )

    def test_create_report(self):
        """Test creating a new report"""
        test_report = {
            "tool_name": f"Reported Tool {datetime.now().strftime('%H%M%S')}",
            "category": "Text Generation",
            "reporter": "Test Reporter",
            "department": "Testing Department",
            "description": "This is a test shadow AI report for API testing purposes"
        }
        
        return self.run_test(
            "Create Report",
            "POST",
            "reports",
            200,
            data=test_report,
            description="Submit a new shadow AI report"
        )

    def test_get_activities(self):
        """Test get activities endpoint"""
        return self.run_test(
            "Get Activities",
            "GET",
            "activities",
            200,
            description="Retrieve recent system activities"
        )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Shadow AI Governance Platform API Tests")
        print(f"   Base URL: {self.base_url}")
        print(f"   API URL: {self.api_url}")
        print("=" * 60)

        # Test basic connectivity
        self.test_root_endpoint()
        
        # Test dashboard
        self.test_dashboard_stats()
        
        # Test tools endpoints
        self.test_get_tools()
        tool_success, tool_id = self.test_create_tool()
        self.test_get_tool_by_id(tool_id)
        
        # Test AI risk assessment (critical feature)
        if tool_id:
            print("\n🤖 Testing AI Risk Assessment (Critical Feature)")
            self.test_assess_risk(tool_id)
        
        # Test policies endpoints
        self.test_get_policies()
        self.test_create_policy()
        
        # Test reports endpoints
        self.test_get_reports()
        self.test_create_report()
        
        # Test activities
        self.test_get_activities()

        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed!")
            return 1

def main():
    tester = ShadowAIGovernanceAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())