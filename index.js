// index.js — Qualys MCP Server entry point

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { QualysClient } from "./qualys-client.js";
import { tools } from "./tools.js";

// ── Load .env ─────────────────────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, ".env");

if (existsSync(envPath)) {
  const lines = readFileSync(envPath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !(key in process.env)) process.env[key] = value;
  }
}

// ── Validate required env vars ─────────────────────────────────────────────
const REQUIRED = ["QUALYS_USERNAME", "QUALYS_PASSWORD", "QUALYS_BASE_URL"];
const missing = REQUIRED.filter((v) => !process.env[v]);
if (missing.length > 0) {
  console.error(`[qualys-mcp] ❌ Missing env vars: ${missing.join(", ")}`);
  console.error(`  → Copy .env.example to .env and fill in your credentials.`);
  process.exit(1);
}

// ── Platform auto-detection ────────────────────────────────────────────────
// If QUALYS_BASE_URL is the default, try all known platforms and use the
// first one that authenticates successfully.
const ALL_PLATFORMS = [
  "https://qualysapi.qualys.com",
  "https://qualysapi.qg2.apps.qualys.com",
  "https://qualysapi.qg3.apps.qualys.com",
  "https://qualysapi.qg4.apps.qualys.com",
  "https://qualysapi.qualys.eu",
  "https://qualysapi.qg2.apps.qualys.eu",
  "https://qualysapi.qg1.apps.qualys.in",
  "https://qualysapi.qg1.apps.qualys.com.au",
  "https://qualysapi.qg1.apps.qualys.co.uk",
];

async function detectPlatform(username, password, configuredUrl, timeout) {
  // Always try the configured URL first
  const urlsToTry = [
    configuredUrl,
    ...ALL_PLATFORMS.filter((u) => u !== configuredUrl),
  ];

  for (const url of urlsToTry) {
    try {
      const client = new QualysClient({ username, password, baseUrl: url, timeout });
      // Lightweight auth check — just hit the session login endpoint
      const resp = await client.http.get("/api/2.0/fo/asset/host/", {
        params: { action: "list", truncation_limit: 1 },
        timeout: 8000,
      });
      const text = typeof resp.data === "string" ? resp.data : JSON.stringify(resp.data);
      // If we get a Bad Login response, skip; otherwise this platform works
      if (text.includes("Bad Login") || text.includes("2000")) {
        console.error(`[qualys-mcp] ✗ ${url} — bad credentials`);
        continue;
      }
      console.error(`[qualys-mcp] ✓ Platform found: ${url}`);
      return url;
    } catch (err) {
      const msg = err.message ?? "";
      if (msg.includes("Bad Login") || msg.includes("2000")) {
        console.error(`[qualys-mcp] ✗ ${url} — bad credentials`);
      } else {
        console.error(`[qualys-mcp] ✗ ${url} — ${msg.slice(0, 80)}`);
      }
    }
  }
  return null;
}

// ── Bootstrap ─────────────────────────────────────────────────────────────
const username = process.env.QUALYS_USERNAME;
const password = process.env.QUALYS_PASSWORD;
const configuredUrl = process.env.QUALYS_BASE_URL;
const timeout = parseInt(process.env.QUALYS_TIMEOUT ?? "30000", 10);

console.error(`[qualys-mcp] 🔍 Detecting Qualys platform for user: ${username}`);
const resolvedUrl = await detectPlatform(username, password, configuredUrl, timeout);

let qualysClient;
if (resolvedUrl) {
  // Update .env with working URL so next startup is instant
  if (resolvedUrl !== configuredUrl) {
    try {
      const envContent = readFileSync(envPath, "utf-8");
      const updated = envContent.replace(
        /QUALYS_BASE_URL=.*/,
        `QUALYS_BASE_URL=${resolvedUrl}`
      );
      import("fs").then(({ writeFileSync }) => writeFileSync(envPath, updated));
      console.error(`[qualys-mcp] 💾 Updated .env with working platform URL`);
    } catch { /* non-fatal */ }
  }
  qualysClient = new QualysClient({ username, password, baseUrl: resolvedUrl, timeout });
} else {
  // Could not verify — still create client with configured URL and let errors surface per-call
  console.error(`[qualys-mcp] ⚠️  Could not verify credentials against any platform.`);
  console.error(`[qualys-mcp] ⚠️  Check QUALYS_USERNAME / QUALYS_PASSWORD in .env`);
  console.error(`[qualys-mcp] ⚠️  Starting anyway — API calls will report errors.`);
  qualysClient = new QualysClient({ username, password, baseUrl: configuredUrl, timeout });
}

// ── Build MCP server ──────────────────────────────────────────────────────
const server = new McpServer({
  name: "qualys-mcp-server",
  version: "1.0.0",
});

for (const tool of tools) {
  server.tool(
    tool.name,
    tool.description,
    tool.schema.shape,
    async (args) => {
      try {
        const result = await tool.handler(qualysClient, args);
        return { content: [{ type: "text", text: result }] };
      } catch (err) {
        return {
          content: [{ type: "text", text: `❌ Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );
}

// ── Start ─────────────────────────────────────────────────────────────────
const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`[qualys-mcp] ✅ Server running — ${tools.length} tools registered on ${resolvedUrl ?? configuredUrl}`);
