#!/usr/bin/env python3
"""
Shadow AI Desktop Agent
Monitors AI tool usage on employee computers and reports to central server
"""

import os
import sys
import time
import json
import platform
import uuid
import subprocess
import psutil
import requests
from datetime import datetime, timezone
from threading import Thread
import re

# Configuration
SERVER_URL = "https://shadow-governance.preview.emergentagent.com/api"
CHECK_INTERVAL = 120  # Check every 2 minutes
HEARTBEAT_INTERVAL = 300  # Send heartbeat every 5 minutes

# AI Tool Detection Patterns
AI_TOOLS = {
    "ChatGPT": {
        "urls": ["chat.openai.com", "chatgpt.com"],
        "processes": ["ChatGPT"],
        "category": "Text Generation"
    },
    "Claude": {
        "urls": ["claude.ai"],
        "processes": ["Claude"],
        "category": "Text Generation"
    },
    "GitHub Copilot": {
        "urls": ["github.com/copilot"],
        "processes": ["copilot"],
        "category": "Code Assistant"
    },
    "Midjourney": {
        "urls": ["midjourney.com"],
        "processes": ["Midjourney"],
        "category": "Image Generation"
    },
    "Google Gemini": {
        "urls": ["gemini.google.com"],
        "processes": ["Gemini"],
        "category": "Text Generation"
    },
    "Perplexity": {
        "urls": ["perplexity.ai"],
        "processes": [],
        "category": "Search"
    },
    "Jasper AI": {
        "urls": ["jasper.ai"],
        "processes": [],
        "category": "Content Writing"
    },
    "Notion AI": {
        "urls": [],
        "processes": ["Notion"],
        "category": "Productivity"
    }
}

class AIMonitorAgent:
    def __init__(self):
        self.employee_id = None
        self.employee_name = None
        self.employee_email = None
        self.employee_department = None
        self.machine_id = self._get_machine_id()
        self.running = True
        self.last_activities = {}  # Track last seen time for each tool
        
    def _get_machine_id(self):
        """Generate unique machine identifier"""
        try:
            # Try to get MAC address
            import uuid as uuid_lib
            mac = ':'.join(re.findall('..', '%012x' % uuid_lib.getnode()))
            return f"{platform.node()}-{mac}"
        except:
            return f"{platform.node()}-{uuid.uuid4()}"
    
    def register_employee(self):
        """Register employee with the server"""
        print("\n=== Shadow AI Monitoring Agent ===")
        print("Please provide your information:\n")
        
        self.employee_name = input("Your Name: ").strip()
        self.employee_email = input("Your Email: ").strip()
        self.employee_department = input("Your Department: ").strip()
        
        if not all([self.employee_name, self.employee_email, self.employee_department]):
            print("Error: All fields are required")
            sys.exit(1)
        
        try:
            response = requests.post(
                f"{SERVER_URL}/employees/register",
                json={
                    "name": self.employee_name,
                    "email": self.employee_email,
                    "department": self.employee_department,
                    "machine_id": self.machine_id
                },
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.employee_id = data["id"]
                print(f"\n✓ Registration successful! Employee ID: {self.employee_id}")
                
                # Save credentials
                self._save_credentials()
                return True
            else:
                print(f"Registration failed: {response.text}")
                return False
                
        except Exception as e:
            print(f"Registration error: {str(e)}")
            return False
    
    def _save_credentials(self):
        """Save employee credentials locally"""
        config_file = os.path.expanduser("~/.shadow_ai_agent.json")
        config = {
            "employee_id": self.employee_id,
            "employee_name": self.employee_name,
            "employee_email": self.employee_email,
            "employee_department": self.employee_department,
            "machine_id": self.machine_id
        }
        
        with open(config_file, 'w') as f:
            json.dump(config, f)
    
    def _load_credentials(self):
        """Load saved credentials"""
        config_file = os.path.expanduser("~/.shadow_ai_agent.json")
        
        if os.path.exists(config_file):
            with open(config_file, 'r') as f:
                config = json.load(f)
                self.employee_id = config.get("employee_id")
                self.employee_name = config.get("employee_name")
                self.employee_email = config.get("employee_email")
                self.employee_department = config.get("employee_department")
                return True
        return False
    
    def send_heartbeat(self):
        """Send heartbeat to server"""
        try:
            requests.post(
                f"{SERVER_URL}/employees/{self.employee_id}/heartbeat",
                timeout=5
            )
        except:
            pass
    
    def get_active_window_title(self):
        """Get the title of the currently active window"""
        try:
            if platform.system() == "Windows":
                import win32gui
                return win32gui.GetWindowText(win32gui.GetForegroundWindow())
            elif platform.system() == "Darwin":  # macOS
                script = 'tell application "System Events" to get name of first application process whose frontmost is true'
                return subprocess.check_output(['osascript', '-e', script]).decode('utf-8').strip()
            else:  # Linux
                try:
                    window_id = subprocess.check_output(['xdotool', 'getactivewindow']).decode('utf-8').strip()
                    return subprocess.check_output(['xdotool', 'getwindowname', window_id]).decode('utf-8').strip()
                except:
                    return ""
        except:
            return ""
    
    def detect_ai_tools(self):
        """Detect AI tools being used"""
        detected_tools = {}
        
        # Check active window title
        window_title = self.get_active_window_title()
        
        # Check for AI tools in window title
        for tool_name, tool_info in AI_TOOLS.items():
            # Check URL patterns in window title
            for url_pattern in tool_info["urls"]:
                if url_pattern.lower() in window_title.lower():
                    detected_tools[tool_name] = {
                        "category": tool_info["category"],
                        "url": url_pattern,
                        "window_title": window_title
                    }
                    break
        
        # Check running processes
        for proc in psutil.process_iter(['name']):
            try:
                proc_name = proc.info['name'].lower()
                
                for tool_name, tool_info in AI_TOOLS.items():
                    for process_pattern in tool_info["processes"]:
                        if process_pattern.lower() in proc_name:
                            if tool_name not in detected_tools:
                                detected_tools[tool_name] = {
                                    "category": tool_info["category"],
                                    "url": None,
                                    "window_title": proc_name
                                }
            except:
                pass
        
        return detected_tools
    
    def log_activity(self, tool_name, category, duration, url=None, window_title=None):
        """Log AI tool activity to server"""
        try:
            requests.post(
                f"{SERVER_URL}/employees/{self.employee_id}/activity",
                json={
                    "tool_name": tool_name,
                    "category": category,
                    "duration_seconds": duration,
                    "url": url,
                    "window_title": window_title
                },
                timeout=10
            )
        except Exception as e:
            print(f"Failed to log activity: {str(e)}")
    
    def monitor_loop(self):
        """Main monitoring loop"""
        print("\n✓ Monitoring started. Press Ctrl+C to stop.\n")
        
        last_heartbeat = time.time()
        
        while self.running:
            try:
                # Detect AI tools
                detected_tools = self.detect_ai_tools()
                current_time = time.time()
                
                # Log detected tools
                for tool_name, tool_info in detected_tools.items():
                    # Calculate duration since last detection
                    last_seen = self.last_activities.get(tool_name, current_time)
                    duration = int(current_time - last_seen) if last_seen != current_time else CHECK_INTERVAL
                    
                    # Log activity
                    print(f"[{datetime.now().strftime('%H:%M:%S')}] Detected: {tool_name} ({tool_info['category']}) - {duration}s")
                    
                    self.log_activity(
                        tool_name=tool_name,
                        category=tool_info["category"],
                        duration=duration,
                        url=tool_info.get("url"),
                        window_title=tool_info.get("window_title")
                    )
                    
                    self.last_activities[tool_name] = current_time
                
                # Send heartbeat
                if current_time - last_heartbeat > HEARTBEAT_INTERVAL:
                    self.send_heartbeat()
                    last_heartbeat = current_time
                
                # Wait before next check
                time.sleep(CHECK_INTERVAL)
                
            except KeyboardInterrupt:
                print("\n\nStopping monitoring...")
                self.running = False
                break
            except Exception as e:
                print(f"Error in monitoring loop: {str(e)}")
                time.sleep(CHECK_INTERVAL)
    
    def run(self):
        """Run the agent"""
        # Try to load saved credentials
        if not self._load_credentials():
            # Register new employee
            if not self.register_employee():
                sys.exit(1)
        else:
            print(f"\nWelcome back, {self.employee_name}!")
            print(f"Employee ID: {self.employee_id}")
        
        # Start monitoring
        self.monitor_loop()

if __name__ == "__main__":
    agent = AIMonitorAgent()
    agent.run()