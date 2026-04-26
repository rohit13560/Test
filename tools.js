// tools.js
// Defines all MCP tool schemas and their handler functions.

import { z } from "zod";

export const tools = [

  // ── 1. HOST LIST — v5.0 ───────────────────────────────────────────────────
  {
    name: "qualys_host_list",
    description:
      "List hosts (assets) in the Qualys subscription. Supports filtering by IPs, asset groups, tags, OS, and scan dates.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ips: z.string().optional().describe("Comma-separated IPs or CIDR ranges. E.g. '10.0.0.1,192.168.1.0/24'"),
      ag_ids: z.string().optional().describe("Asset group IDs (comma-separated)"),
      ag_titles: z.string().optional().describe("Asset group titles (comma-separated)"),
      ids: z.string().optional().describe("Host IDs (comma-separated)"),
      id_min: z.number().optional(),
      id_max: z.number().optional(),
      network_ids: z.string().optional(),
      compliance_enabled: z.enum(["0","1"]).optional(),
      no_vm_scan_since: z.string().optional().describe("ISO 8601 date — hosts NOT scanned since this date"),
      vm_scan_since: z.string().optional().describe("ISO 8601 date — hosts scanned since this date"),
      os_pattern: z.string().optional().describe("OS regex pattern, e.g. 'Windows'"),
      truncation_limit: z.number().default(100),
      details: z.enum(["Basic","Basic/AGs","All","All/AGs","None"]).default("Basic"),
      show_tags: z.enum(["0","1"]).default("0"),
      show_igs: z.enum(["0","1"]).default("0"),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      // Use v5.0 (v2.0 is EOL in ~65 days as of Apr 2026)
      const data = await client.get("/api/5.0/fo/asset/host/", params);
      return formatResult(data);
    },
  },

  // ── 2. HOST DETECTIONS — v4.0 ─────────────────────────────────────────────
  {
    name: "qualys_host_detections",
    description:
      "Retrieve vulnerability detections for hosts. Returns QIDs, CVEs, severity, status (New/Active/Fixed/Re-Opened) and more.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ips: z.string().optional().describe("Comma-separated IPs or CIDR ranges"),
      ids: z.string().optional().describe("Host IDs (comma-separated)"),
      ag_ids: z.string().optional(),
      ag_titles: z.string().optional(),
      severities: z.string().optional().describe("Severity levels 1-5, comma-separated. E.g. '4,5'"),
      filter_superseded_qids: z.enum(["0","1"]).default("0"),
      include_ignored: z.enum(["0","1"]).default("0"),
      include_disabled: z.enum(["0","1"]).default("0"),
      status: z.string().optional().describe("New, Active, Fixed, Re-Opened (comma-separated)"),
      qids: z.string().optional().describe("Comma-separated QIDs to filter"),
      detection_updated_since: z.string().optional().describe("ISO 8601 datetime"),
      detection_updated_before: z.string().optional().describe("ISO 8601 datetime"),
      vm_scan_since: z.string().optional().describe("ISO 8601 datetime"),
      show_results: z.enum(["0","1"]).default("1"),
      show_tags: z.enum(["0","1"]).default("0"),
      show_igs: z.enum(["0","1"]).default("0"),
      truncation_limit: z.number().default(100),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      // Use v4.0 (v2.0 is EOL)
      const data = await client.get("/api/4.0/fo/asset/host/vm/detection/", params);
      return formatResult(data);
    },
  },

  // ── 3. KNOWLEDGEBASE ──────────────────────────────────────────────────────
  {
    name: "qualys_knowledgebase",
    description:
      "Search the Qualys KnowledgeBase for vulnerability details by QID, CVE, severity, or category.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ids: z.string().optional().describe("QID(s), comma-separated"),
      id_min: z.number().optional(),
      id_max: z.number().optional(),
      severities: z.string().optional().describe("Severity levels 1-5, comma-separated"),
      published_after: z.string().optional().describe("ISO 8601 date"),
      published_before: z.string().optional().describe("ISO 8601 date"),
      modified_after: z.string().optional().describe("ISO 8601 date"),
      modified_before: z.string().optional().describe("ISO 8601 date"),
      cve_id: z.string().optional().describe("CVE ID, e.g. 'CVE-2021-44228'"),
      vendor_ref: z.string().optional(),
      details: z.enum(["Basic","All","None"]).default("All"),
      show_pci_reasons: z.enum(["0","1"]).default("0"),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/knowledge_base/vuln/", params);
      return formatResult(data);
    },
  },

  // ── 4. SCAN LIST ──────────────────────────────────────────────────────────
  {
    name: "qualys_scan_list",
    description: "List vulnerability scans in the Qualys account.",
    schema: z.object({
      action: z.literal("list").default("list"),
      scan_ref: z.string().optional().describe("Scan reference ID"),
      state: z.string().optional().describe("Running, Paused, Cancelled, Finished, Error, Queued, Loading"),
      processed: z.enum(["0","1"]).optional(),
      launched_after_datetime: z.string().optional().describe("ISO 8601 datetime"),
      launched_before_datetime: z.string().optional().describe("ISO 8601 datetime"),
      type: z.enum(["On-Demand","Scheduled","API"]).optional(),
      target: z.string().optional(),
      user_login: z.string().optional(),
      show_ags: z.enum(["0","1"]).default("0"),
      show_op: z.enum(["0","1"]).default("0"),
      show_status: z.enum(["0","1"]).default("1"),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/scan/", params);
      return formatResult(data);
    },
  },

  // ── 5. LAUNCH SCAN ────────────────────────────────────────────────────────
  {
    name: "qualys_scan_launch",
    description: "Launch a new vulnerability scan.",
    schema: z.object({
      action: z.literal("launch").default("launch"),
      scan_title: z.string().describe("Descriptive title for the scan"),
      ip: z.string().optional().describe("Comma-separated IPs or CIDR ranges"),
      ag_ids: z.string().optional().describe("Asset group IDs"),
      ag_titles: z.string().optional(),
      iscanner_name: z.string().optional().describe("Scanner appliance name"),
      option_id: z.string().optional().describe("Option profile ID"),
      option_title: z.string().optional(),
      priority: z.number().min(0).max(9).default(0),
    }),
    async handler(client, args) {
      const params = { action: "launch", ...args };
      const data = await client.post("/api/2.0/fo/scan/", params);
      return formatResult(data);
    },
  },

  // ── 6. FETCH SCAN ─────────────────────────────────────────────────────────
  {
    name: "qualys_scan_fetch",
    description: "Fetch detailed results for a completed scan by scan reference.",
    schema: z.object({
      action: z.literal("fetch").default("fetch"),
      scan_ref: z.string().describe("Scan reference, e.g. 'scan/123456789.12345'"),
      mode: z.enum(["brief","extended"]).default("extended"),
      ips: z.string().optional(),
      output_format: z.enum(["json_extended","json","xml"]).default("json_extended"),
    }),
    async handler(client, args) {
      const params = { action: "fetch", ...args };
      const data = await client.get("/api/2.0/fo/scan/", params);
      return formatResult(data);
    },
  },

  // ── 7. SCAN ACTION ────────────────────────────────────────────────────────
  {
    name: "qualys_scan_action",
    description: "Cancel, pause, or resume an in-progress vulnerability scan.",
    schema: z.object({
      action: z.enum(["cancel","pause","resume"]).describe("Action to perform"),
      scan_ref: z.string().describe("Scan reference, e.g. 'scan/123456789.12345'"),
    }),
    async handler(client, args) {
      const data = await client.post("/api/2.0/fo/scan/", args);
      return formatResult(data);
    },
  },

  // ── 8. REPORT LIST ────────────────────────────────────────────────────────
  {
    name: "qualys_report_list",
    description: "List saved reports in the Qualys account.",
    schema: z.object({
      action: z.literal("list").default("list"),
      id: z.string().optional(),
      state: z.string().optional().describe("Finished, Running, Error"),
      launched_after_datetime: z.string().optional(),
      launched_before_datetime: z.string().optional(),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/report/", params);
      return formatResult(data);
    },
  },

  // ── 9. LAUNCH REPORT ─────────────────────────────────────────────────────
  {
    name: "qualys_report_launch",
    description: "Launch a new report based on a saved template.",
    schema: z.object({
      action: z.literal("launch").default("launch"),
      template_id: z.string().describe("Report template ID"),
      report_title: z.string(),
      output_format: z.enum(["pdf","mht","html","xml","csv","docx"]).default("pdf"),
      ips: z.string().optional(),
      ag_ids: z.string().optional(),
      report_refs: z.string().optional(),
    }),
    async handler(client, args) {
      const params = { action: "launch", ...args };
      const data = await client.post("/api/2.0/fo/report/", params);
      return formatResult(data);
    },
  },

  // ── 10. FETCH REPORT ─────────────────────────────────────────────────────
  {
    name: "qualys_report_fetch",
    description: "Download a finished report by ID.",
    schema: z.object({
      action: z.literal("fetch").default("fetch"),
      id: z.string().describe("Report ID"),
    }),
    async handler(client, args) {
      const params = { action: "fetch", ...args };
      const resp = await client.http.get("/api/2.0/fo/report/", {
        params,
        responseType: "arraybuffer",
      });
      const contentType = resp.headers["content-type"] || "";
      if (contentType.includes("text") || contentType.includes("xml")) {
        return { content: Buffer.from(resp.data).toString("utf-8"), contentType };
      }
      return {
        content: Buffer.from(resp.data).toString("base64"),
        contentType,
        encoding: "base64",
        note: "Binary content encoded as base64.",
      };
    },
  },

  // ── 11. ASSET IP ──────────────────────────────────────────────────────────
  {
    name: "qualys_asset_ip",
    description: "Add, update, or list IP addresses in the Qualys asset inventory.",
    schema: z.object({
      action: z.enum(["list","add","update"]),
      ips: z.string().optional(),
      ids: z.string().optional(),
      network_id: z.string().optional(),
      enable_vm: z.enum(["0","1"]).optional(),
      enable_pc: z.enum(["0","1"]).optional(),
      ag_ids: z.string().optional(),
      ag_titles: z.string().optional(),
      tracking_method: z.enum(["IP","DNS","NETBIOS","EC2","INSTANCE_ID"]).optional(),
      comment: z.string().optional(),
    }),
    async handler(client, args) {
      const data = args.action === "list"
        ? await client.get("/api/2.0/fo/asset/ip/", args)
        : await client.post("/api/2.0/fo/asset/ip/", args);
      return formatResult(data);
    },
  },

  // ── 12. ASSET GROUPS ─────────────────────────────────────────────────────
  {
    name: "qualys_asset_groups",
    description: "List, add, edit, or delete asset groups in Qualys.",
    schema: z.object({
      action: z.enum(["list","add","edit","delete"]),
      ids: z.string().optional(),
      title: z.string().optional(),
      ips: z.string().optional(),
      comment: z.string().optional(),
      show_attributes: z.string().optional(),
    }),
    async handler(client, args) {
      const data = args.action === "list"
        ? await client.get("/api/2.0/fo/asset/group/", args)
        : await client.post("/api/2.0/fo/asset/group/", args);
      return formatResult(data);
    },
  },

  // ── 13. OPTION PROFILES ───────────────────────────────────────────────────
  {
    name: "qualys_option_profiles",
    description: "List scan option profiles available in the Qualys account.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ids: z.string().optional(),
      titles: z.string().optional(),
      show_host_alive_check: z.enum(["0","1"]).default("0"),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/subscription/option_profile/vm/", params);
      return formatResult(data);
    },
  },

  // ── 14. SCANNER APPLIANCES ────────────────────────────────────────────────
  {
    name: "qualys_scanner_appliances",
    description: "List scanner appliances registered in the Qualys account.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ids: z.string().optional(),
      names: z.string().optional(),
      show_tags: z.enum(["0","1"]).default("0"),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/appliance/", params);
      return formatResult(data);
    },
  },

  // ── 15. ACTIVITY LOG ──────────────────────────────────────────────────────
  {
    name: "qualys_activity_log",
    description: "Retrieve the activity log showing API calls and user actions.",
    schema: z.object({
      action: z.literal("list").default("list"),
      since_datetime: z.string().optional().describe("ISO 8601 datetime"),
      until_datetime: z.string().optional().describe("ISO 8601 datetime"),
      user_login: z.string().optional(),
      truncation_limit: z.number().default(100),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/activity_log/", params);
      return formatResult(data);
    },
  },

  // ── 16. WAS WEBAPPS ───────────────────────────────────────────────────────
  {
    name: "qualys_was_webapps",
    description: "List web applications registered in Qualys WAS.",
    schema: z.object({
      limit: z.number().default(100),
      offset: z.number().default(0),
    }),
    async handler(client, args) {
      const body = `<ServiceRequest><preferences><limitResults>${args.limit}</limitResults><startFromOffset>${args.offset}</startFromOffset></preferences></ServiceRequest>`;
      const resp = await client.http.post("/qps/rest/3.0/search/was/webapp", body, {
        headers: { "Content-Type": "text/xml" },
      });
      return formatResult(await client._parse(resp.data));
    },
  },

  // ── 17. WAS SCAN LIST ─────────────────────────────────────────────────────
  {
    name: "qualys_was_scan_list",
    description: "List WAS (Web Application Scanning) scans.",
    schema: z.object({
      limit: z.number().default(100),
      offset: z.number().default(0),
    }),
    async handler(client, args) {
      const body = `<ServiceRequest><preferences><limitResults>${args.limit}</limitResults><startFromOffset>${args.offset}</startFromOffset></preferences></ServiceRequest>`;
      const resp = await client.http.post("/qps/rest/3.0/search/was/wasscan", body, {
        headers: { "Content-Type": "text/xml" },
      });
      return formatResult(await client._parse(resp.data));
    },
  },

  // ── 18. CLOUD AGENTS ──────────────────────────────────────────────────────
  {
    name: "qualys_cloud_agents",
    description: "List Qualys Cloud Agents deployed in the environment.",
    schema: z.object({
      action: z.literal("list").default("list"),
      ids: z.string().optional(),
      platform: z.string().optional().describe("e.g. 'Windows', 'Linux'"),
      status: z.string().optional().describe("e.g. 'Active', 'Inactive'"),
      truncation_limit: z.number().default(100),
    }),
    async handler(client, args) {
      const params = { action: "list", ...args };
      const data = await client.get("/api/2.0/fo/cloud/agent/", params);
      return formatResult(data);
    },
  },

];

function formatResult(data) {
  return JSON.stringify(data, null, 2);
}
