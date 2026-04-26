# Qualys MCP Server

A [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server that exposes the **Qualys Security Platform APIs** as MCP tools — letting Claude, Cursor, or any MCP client query vulnerabilities, manage scans, fetch reports, and more.

---

## 📁 Project Directory

```
D:\code\qualys-mcp-server\
├── index.js            ← MCP server entry point
├── qualys-client.js    ← Qualys HTTP client (Basic Auth, XML parsing)
├── tools.js            ← All 18 MCP tool definitions
├── package.json        ← Node.js project metadata
├── install.bat         ← One-click dependency installer & test runner
├── .env.example        ← Template for credentials
├── .env                ← Your credentials (never commit this!)
└── README.md           ← This file
```

---

## ⚙️ Setup

### 1. Install dependencies

**Option A — Double-click installer (easiest):**
```
D:\code\qualys-mcp-server\install.bat
```

**Option B — Manual terminal:**
```bash
cd D:\code\qualys-mcp-server
npm install
```

### 2. Configure credentials

Your `.env` file is already configured at `D:\code\qualys-mcp-server\.env`.

To update credentials manually:
```env
QUALYS_USERNAME=your_qualys_username
QUALYS_PASSWORD=your_qualys_password
QUALYS_BASE_URL=https://qualysapi.qualys.com
QUALYS_TIMEOUT=30000
```

**Finding your platform URL:** Log in to Qualys → Help → About → look for "Security Operations Center (SOC)".

| Platform | URL |
|---|---|
| US Platform 1 | `https://qualysapi.qualys.com` |
| US Platform 2 | `https://qualysapi.qg2.apps.qualys.com` |
| US Platform 3 | `https://qualysapi.qg3.apps.qualys.com` |
| US Platform 4 | `https://qualysapi.qg4.apps.qualys.com` |
| EU Platform 1 | `https://qualysapi.qualys.eu` |
| EU Platform 2 | `https://qualysapi.qg2.apps.qualys.eu` |
| IN Platform 1 | `https://qualysapi.qg1.apps.qualys.in` |
| AU Platform 1 | `https://qualysapi.qg1.apps.qualys.com.au` |
| UK Platform 1 | `https://qualysapi.qg1.apps.qualys.co.uk` |

### 3. Test the server manually

```bash
cd D:\code\qualys-mcp-server
node index.js
```

You should see:
```
[qualys-mcp] ✅  Server running — 18 tools registered.
```

---

## 🔌 Configure in Claude Desktop

**Config file location:**
```
C:\Users\Rohit\AppData\Roaming\Claude\claude_desktop_config.json
```

This file is already configured. It contains:

```json
{
  "mcpServers": {
    "qualys": {
      "command": "node",
      "args": ["D:\\code\\qualys-mcp-server\\index.js"]
    }
  }
}
```

**After any changes:** Fully quit and reopen Claude Desktop. The Qualys MCP server starts automatically. Look for the 🔌 tools icon to confirm it's connected.

---

## 🖱️ Configure in Cursor

**Config file location:**
```
C:\Users\Rohit\.cursor\mcp.json
```

This file is already configured. It contains:

```json
{
  "mcpServers": {
    "qualys": {
      "command": "node",
      "args": ["D:\\code\\qualys-mcp-server\\index.js"]
    }
  }
}
```

### Steps to verify in Cursor:

1. Open **Cursor**
2. Go to **File → Preferences → Cursor Settings** (or press `Ctrl + Shift + J`)
3. Click the **MCP** tab in the left sidebar
4. You should see **qualys** listed with a green ✅ status and 18 tools
5. If it shows as disconnected, click **Refresh** or restart Cursor

### Using Qualys tools in Cursor:

In any Cursor chat (Agent mode), you can now ask:
```
@qualys list all my hosts
```
```
@qualys show critical vulnerabilities on 10.0.0.1
```
```
@qualys search KnowledgeBase for CVE-2024-1234
```

> **Note:** MCP tool calls in Cursor require **Agent mode** (not normal chat). Make sure you're in Agent mode by clicking the mode selector at the bottom of the chat panel.

---

## 🛠️ Available Tools (18)

| Tool | Description |
|---|---|
| `qualys_host_list` | List hosts/assets in subscription |
| `qualys_host_detections` | Get vulnerability detections per host |
| `qualys_knowledgebase` | Search Qualys KB by QID, CVE, severity |
| `qualys_scan_list` | List vulnerability scans |
| `qualys_scan_launch` | Launch a new vulnerability scan |
| `qualys_scan_fetch` | Fetch results of a completed scan |
| `qualys_scan_action` | Cancel, pause, or resume a scan |
| `qualys_report_list` | List saved reports |
| `qualys_report_launch` | Launch a new report from a template |
| `qualys_report_fetch` | Download a finished report |
| `qualys_asset_ip` | Add/list/update IPs in asset inventory |
| `qualys_asset_groups` | Manage asset groups |
| `qualys_option_profiles` | List scan option profiles |
| `qualys_scanner_appliances` | List scanner appliances |
| `qualys_activity_log` | View API/user activity log |
| `qualys_was_webapps` | List WAS web applications |
| `qualys_was_scan_list` | List WAS scans |
| `qualys_cloud_agents` | List Cloud Agents |

---

## 💬 Example Prompts

```
Show me all critical (severity 5) vulnerabilities on 10.0.0.0/24
```
```
List all running scans in my Qualys account
```
```
Search the KnowledgeBase for CVE-2021-44228 (Log4Shell)
```
```
Launch a full vulnerability scan on 192.168.1.100 using option profile 12345
```
```
Show me all hosts that haven't been scanned in the last 30 days
```

---

## 🔐 Security Notes

- Never commit `.env` to version control — it contains your credentials.
- Credentials are transmitted over HTTPS using HTTP Basic Auth on every API call.
- The `X-Requested-With: qualys-mcp-server` header is included as required by Qualys API v2.
- API access must be enabled on your Qualys subscription (paid feature — contact Qualys support if needed).

---

## 📚 References

- [Qualys API Documentation](https://www.qualys.com/documentation)
- [Qualys VM/PC API User Guide](https://cdn2.qualys.com/docs/qualys-api-vmpc-user-guide.pdf)
- [Qualys API Quick Reference](https://cdn2.qualys.com/docs/qualys-api-quick-reference.pdf)
- [MCP SDK Documentation](https://modelcontextprotocol.io/docs)
- [Cursor MCP Documentation](https://docs.cursor.com/context/model-context-protocol)
