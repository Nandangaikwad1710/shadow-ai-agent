# Shadow AI Desktop Agent

## Installation

### Prerequisites
```bash
pip install psutil requests
```

### Platform-specific requirements:

**Windows:**
```bash
pip install pywin32
```

**Linux:**
```bash
sudo apt-get install xdotool  # For window detection
```

**macOS:**
No additional requirements

## Usage

### First time setup:
```bash
python shadow_ai_agent.py
```

You'll be prompted to enter:
- Your Name
- Your Email
- Your Department

The agent will register with the central server and save credentials locally.

### Subsequent runs:
```bash
python shadow_ai_agent.py
```

The agent will automatically use saved credentials.

## What it monitors:

### Browser-based AI Tools (detected via window title):
- ChatGPT (chat.openai.com, chatgpt.com)
- Claude (claude.ai)
- GitHub Copilot
- Google Gemini (gemini.google.com)
- Midjourney (midjourney.com)
- Perplexity (perplexity.ai)
- Jasper AI (jasper.ai)

### Desktop Applications:
- Notion AI
- VS Code with Copilot
- Any AI desktop app

## How it works:

1. **Registration**: On first run, employee provides their information
2. **Monitoring**: Checks every 2 minutes for:
   - Active window titles (detects browser-based AI tools)
   - Running processes (detects desktop AI applications)
3. **Reporting**: Sends detected AI tool usage to central dashboard
4. **Heartbeat**: Sends status update every 5 minutes

## Privacy:

- Agent is visible in system tray/taskbar
- Only monitors AI tool usage, not general computer activity
- No screenshots or keystroke logging
- No access to file contents or personal data
- Employees can stop the agent anytime (Ctrl+C)

## Configuration:

Edit the following in `shadow_ai_agent.py`:

```python
SERVER_URL = "https://your-server.com/api"  # Your server URL
CHECK_INTERVAL = 120  # Check interval in seconds
HEARTBEAT_INTERVAL = 300  # Heartbeat interval in seconds
```

## Building Executables:

### Windows .exe:
```bash
pip install pyinstaller
pyinstaller --onefile --windowed shadow_ai_agent.py
```

### macOS .app:
```bash
pip install py2app
python setup.py py2app
```

### Linux binary:
```bash
pyinstaller --onefile shadow_ai_agent.py
```

## Deployment:

1. Build executable for target platform
2. Distribute to employee computers
3. Set up to run on startup (optional)
4. Employees run and register on first launch
5. Monitor usage from central dashboard

## Troubleshooting:

**Agent not detecting tools:**
- Ensure browser has AI tool URL in title
- Check if process names match patterns
- Try running with elevated permissions

**Connection errors:**
- Verify SERVER_URL is correct
- Check firewall settings
- Ensure server is accessible from employee network

**Registration fails:**
- Check email format
- Ensure all fields are filled
- Verify server is running

## Support:

For issues or questions, contact your IT administrator.