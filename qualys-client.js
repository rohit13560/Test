// qualys-client.js
// Handles all HTTP communication with the Qualys API platform.

import axios from "axios";
import { parseStringPromise } from "xml2js";

export class QualysClient {
  constructor({ username, password, baseUrl, timeout = 30000 }) {
    if (!username || !password || !baseUrl) {
      throw new Error("QualysClient requires username, password, and baseUrl.");
    }
    this.username = username;
    this.password = password;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.timeout = timeout;

    // Build Basic Auth header manually to avoid any encoding issues
    // with special characters like @ in passwords
    const token = Buffer.from(`${username}:${password}`).toString("base64");

    this.http = axios.create({
      baseURL: this.baseUrl,
      timeout,
      headers: {
        "Authorization": `Basic ${token}`,
        "X-Requested-With": "qualys-mcp-server",
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    // Intercept responses to surface Qualys API error codes clearly
    this.http.interceptors.response.use(
      (res) => res,
      (err) => {
        const detail = err.response?.data ?? err.message;
        const status = err.response?.status ?? "N/A";
        throw new Error(`Qualys API error [HTTP ${status}]: ${typeof detail === "string" ? detail.slice(0, 500) : JSON.stringify(detail)}`);
      }
    );
  }

  /** GET request — returns parsed XML as JS object or raw text */
  async get(path, params = {}) {
    // Remove undefined/null params
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
    );
    const resp = await this.http.get(path, { params: clean });
    return this._parse(resp.data);
  }

  /** POST request with form-encoded body */
  async post(path, body = {}) {
    const clean = Object.fromEntries(
      Object.entries(body).filter(([, v]) => v !== undefined && v !== null)
    );
    const form = new URLSearchParams(clean).toString();
    const resp = await this.http.post(path, form);
    return this._parse(resp.data);
  }

  /** Parse XML → JS object; fall back to raw string */
  async _parse(data) {
    if (typeof data === "string" && data.trim().startsWith("<")) {
      try {
        const parsed = await parseStringPromise(data, {
          explicitArray: false,
          ignoreAttrs: false,
          mergeAttrs: true,
        });
        // Surface Qualys API-level errors
        const code = parsed?.SIMPLE_RETURN?.RESPONSE?.CODE;
        const text = parsed?.SIMPLE_RETURN?.RESPONSE?.TEXT;
        if (code && code !== "0") {
          throw new Error(`Qualys API error code ${code}: ${text}`);
        }
        return parsed;
      } catch (e) {
        if (e.message.startsWith("Qualys API error")) throw e;
        return data;
      }
    }
    return data;
  }
}
