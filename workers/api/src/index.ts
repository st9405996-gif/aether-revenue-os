import { Hono } from "hono";
import { jwtVerify, createRemoteJWKSet } from "jose";

type Role = "owner" | "admin" | "operator" | "viewer";
interface Env {
  DB: D1Database;
  CF_ACCESS_TEAM_DOMAIN: string;
  CF_ACCESS_AUD: string;
  ALLOWED_EMAILS: string;
  OWNER_EMAIL?: string;
}
type Identity = { email: string; role: Role };
type AppEnv = { Bindings: Env; Variables: { identity: Identity } };
type Resource = "companies" | "contacts" | "leads" | "deals" | "activities" | "tasks";

const app = new Hono<AppEnv>();

function jsonError(message: string, status: 400 | 401 | 403 | 404 | 500 | 503) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}

const resourceFields: Record<Resource, { fields: string[]; required: string[] }> = {
  companies: {
    fields: ["name", "website", "domain", "country_code", "market", "industry", "employee_range", "notes"],
    required: ["name"]
  },
  contacts: {
    fields: ["company_id", "first_name", "last_name", "job_title", "email", "phone", "linkedin_url", "timezone", "notes"],
    required: ["first_name"]
  },
  leads: {
    fields: ["company_id", "contact_id", "title", "status", "source", "market", "fit_score", "fit_reason", "next_step"],
    required: ["title"]
  },
  deals: {
    fields: ["company_id", "contact_id", "lead_id", "name", "stage", "amount_minor", "currency", "expected_close_date", "probability", "loss_reason"],
    required: ["name"]
  },
  activities: {
    fields: ["entity_type", "entity_id", "activity_type", "subject", "body", "occurred_at"],
    required: ["entity_type", "entity_id", "activity_type", "subject"]
  },
  tasks: {
    fields: ["entity_type", "entity_id", "title", "description", "status", "priority", "due_at", "assigned_to"],
    required: ["title"]
  }
};

const resources = Object.keys(resourceFields) as Resource[];
const writeRoles: Role[] = ["owner", "admin", "operator"];
const privilegedRoles: Role[] = ["owner", "admin"];

function isRole(value: string): value is Role {
  return ["owner", "admin", "operator", "viewer"].includes(value);
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function textValue(value: unknown, max = 2000): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}
function validEnum(value: unknown, values: string[]): boolean {
  return typeof value === "string" && values.includes(value);
}

app.get("/health", (c) => c.json({ status: "ok", service: "aether-revenue-os-api" }));

app.use("/api/*", async (c, next) => {
  const teamDomain = c.env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const audience = c.env.CF_ACCESS_AUD?.trim();
  const allowlist = (c.env.ALLOWED_EMAILS ?? "")
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);

  if (!teamDomain || !audience || allowlist.length === 0) {
    return jsonError("Access is not configured.", 503);
  }
  const token = c.req.header("Cf-Access-Jwt-Assertion");
  if (!token) return jsonError("Authentication required.", 401);

  try {
    const jwks = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(token, jwks, {
      audience,
      issuer: `https://${teamDomain}`
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || !allowlist.includes(email)) {
      return jsonError("This account is not allowed to access Revenue OS.", 403);
    }

    const user = await c.env.DB.prepare(
      "SELECT role, disabled FROM users WHERE email = ? LIMIT 1"
    ).bind(email).first<{ role: string; disabled: number }>();

    if (user?.disabled === 1) return jsonError("This account has been disabled.", 403);
    const configuredOwner = (c.env.OWNER_EMAIL ?? "").trim().toLowerCase();
    const role: Role = user && isRole(user.role)
      ? user.role
      : (configuredOwner && configuredOwner === email ? "owner" : "viewer");

    c.set("identity", { email, role });
    await next();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes("no such table")) {
      return jsonError("Database migrations have not been applied.", 503);
    }
    return jsonError("Invalid or expired access session.", 401);
  }
});

app.get("/api/me", (c) => c.json(c.get("identity")));

app.get("/api/approvals", async (c) => {
  const result = await c.env.DB.prepare(
    "SELECT id, action_type, target_type, target_id, summary, status, requested_by, created_at, reviewed_at FROM approvals ORDER BY created_at DESC LIMIT 100"
  ).all();
  return c.json({ approvals: result.results ?? [] });
});

app.post("/api/approvals", async (c) => {
  const identity = c.get("identity");
  if (!privilegedRoles.includes(identity.role)) {
    return jsonError("Only admins and owners can request privileged approvals.", 403);
  }
  const body = await c.req.json<{
    actionType?: string; targetType?: string; targetId?: string; summary?: string;
  }>().catch(() => null);

  if (!body || !textValue(body.actionType, 80) || !textValue(body.targetType, 80) ||
      !textValue(body.summary, 1000) ||
      (body.targetId !== undefined && typeof body.targetId !== "string")) {
    return jsonError("Valid actionType, targetType and summary are required.", 400);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO approvals (id, action_type, target_type, target_id, summary, status, requested_by, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)"
    ).bind(id, textValue(body.actionType, 80), textValue(body.targetType, 80),
      typeof body.targetId === "string" ? body.targetId.slice(0, 200) : null,
      textValue(body.summary, 1000), identity.email, now),
    c.env.DB.prepare(
      "INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'approval.requested', 'approval', ?, ?, ?)"
    ).bind(crypto.randomUUID(), identity.email, id,
      JSON.stringify({ actionType: textValue(body.actionType, 80) }), now)
  ]);
  return c.json({ approval: { id, status: "pending" } }, 201);
});

app.get("/api/activity", async (c) => {
  const result = await c.env.DB.prepare(
    "SELECT id, actor_email, action, target_type, target_id, details_json, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100"
  ).all();
  return c.json({ activity: result.results ?? [] });
});

function validateResource(resource: Resource, body: Record<string, unknown>): string | null {
  const config = resourceFields[resource];
  const numericFields = new Set(["fit_score", "amount_minor", "probability"]);
  for (const field of config.fields) {
    const value = body[field];
    if (value === undefined || value === null) continue;
    if (numericFields.has(field)) {
      if (typeof value !== "number" || !Number.isFinite(value)) return `${field} must be a number.`;
    } else if (typeof value !== "string") {
      return `${field} must be text.`;
    } else if (value.length > (["notes", "body", "description", "fit_reason", "next_step", "loss_reason"].includes(field) ? 5000 : 500)) {
      return `${field} is too long.`;
    }
  }
  for (const field of config.required) {
    if (!textValue(body[field], field === "notes" || field === "body" || field === "description" ? 5000 : 500)) {
      return `${field} is required and must be a non-empty string.`;
    }
  }
  if (resource === "leads") {
    if (body.status !== undefined && !validEnum(body.status, ["new", "researching", "qualified", "disqualified", "converted"])) return "Invalid lead status.";
    if (body.fit_score !== undefined && (!Number.isInteger(body.fit_score) || Number(body.fit_score) < 0 || Number(body.fit_score) > 100)) return "fit_score must be an integer from 0 to 100.";
  }
  if (resource === "deals") {
    if (body.stage !== undefined && !validEnum(body.stage, ["prospecting", "qualification", "proposal", "negotiation", "won", "lost"])) return "Invalid deal stage.";
    if (body.amount_minor !== undefined && (!Number.isSafeInteger(body.amount_minor) || Number(body.amount_minor) < 0)) return "amount_minor must be a non-negative safe integer.";
    if (body.probability !== undefined && (!Number.isInteger(body.probability) || Number(body.probability) < 0 || Number(body.probability) > 100)) return "probability must be an integer from 0 to 100.";
    if (body.currency !== undefined && (typeof body.currency !== "string" || !/^[A-Za-z]{3}$/.test(body.currency))) return "currency must be a three-letter code.";
  }
  if (resource === "activities") {
    if (!validEnum(body.entity_type, ["company", "contact", "lead", "deal"])) return "Invalid activity entity_type.";
    if (!validEnum(body.activity_type, ["note", "call", "meeting", "email", "status_change", "system"])) return "Invalid activity_type.";
  }
  if (resource === "tasks") {
    if (body.entity_type !== undefined && !validEnum(body.entity_type, ["company", "contact", "lead", "deal"])) return "Invalid task entity_type.";
    if (body.status !== undefined && !validEnum(body.status, ["open", "in_progress", "completed", "cancelled"])) return "Invalid task status.";
    if (body.priority !== undefined && !validEnum(body.priority, ["low", "normal", "high"])) return "Invalid task priority.";
  }
  return null;
}

async function relatedEntityExists(db: D1Database, type: string, id: string): Promise<boolean> {
  const tableByType: Record<string, string> = {
    company: "companies", contact: "contacts", lead: "leads", deal: "deals"
  };
  const table = tableByType[type];
  if (!table) return false;
  const row = await db.prepare(`SELECT id FROM ${table} WHERE id = ? AND archived_at IS NULL LIMIT 1`)
    .bind(id).first<{ id: string }>();
  return Boolean(row);
}

app.get("/api/crm/:resource", async (c) => {
  const resource = c.req.param("resource") as Resource;
  if (!resources.includes(resource)) return jsonError("Unknown CRM resource.", 404);
  const limitRaw = Number(c.req.query("limit") ?? "50");
  const limit = Number.isInteger(limitRaw) ? Math.min(Math.max(limitRaw, 1), 100) : 50;
  const archiveFilter = ["companies", "contacts", "leads", "deals"].includes(resource)
    ? "WHERE archived_at IS NULL"
    : "";
  const result = await c.env.DB.prepare(
    `SELECT * FROM ${resource} ${archiveFilter} ORDER BY created_at DESC LIMIT ?`
  ).bind(limit).all();
  return c.json({ [resource]: result.results ?? [] });
});

app.post("/api/crm/:resource", async (c) => {
  const identity = c.get("identity");
  if (!writeRoles.includes(identity.role)) return jsonError("Read-only role. CRM write access is required.", 403);
  const resource = c.req.param("resource") as Resource;
  if (!resources.includes(resource)) return jsonError("Unknown CRM resource.", 404);
  const body = await c.req.json<unknown>().catch(() => null);
  if (!isRecord(body)) return jsonError("A JSON object is required.", 400);
  const validationError = validateResource(resource, body);
  if (validationError) return jsonError(validationError, 400);

  if (resource === "tasks" && Boolean(body.entity_type) !== Boolean(body.entity_id)) {
    return jsonError("Tasks must provide both entity_type and entity_id, or neither.", 400);
  }
  if (resource === "activities" || (resource === "tasks" && body.entity_type && body.entity_id)) {
    if (!(await relatedEntityExists(c.env.DB, String(body.entity_type), String(body.entity_id)))) {
      return jsonError("The referenced CRM entity does not exist or is archived.", 400);
    }
  }
  const references: Array<[string, string]> = [];
  if (["contacts", "leads", "deals"].includes(resource) && body.company_id) references.push(["company", String(body.company_id)]);
  if (["leads", "deals"].includes(resource) && body.contact_id) references.push(["contact", String(body.contact_id)]);
  if (resource === "deals" && body.lead_id) references.push(["lead", String(body.lead_id)]);
  for (const [type, refId] of references) {
    if (!(await relatedEntityExists(c.env.DB, type, refId))) {
      return jsonError(`Referenced ${type} record does not exist or is archived.`, 400);
    }
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const config = resourceFields[resource];
  const record: Record<string, unknown> = {};
  for (const field of config.fields) {
    if (body[field] !== undefined) {
      record[field] = field === "currency" && typeof body[field] === "string"
        ? body[field].toUpperCase()
        : body[field];
    }
  }
  record.id = id;
  record.created_by = identity.email;
  record.created_at = now;
  record.updated_at = now;
  if (["companies", "contacts", "leads", "deals"].includes(resource)) {
    record.owner_email = identity.email;
  }
  if (resource === "leads" && record.status === undefined) record.status = "new";
  if (resource === "deals" && record.stage === undefined) record.stage = "prospecting";
  if (resource === "tasks") {
    if (record.status === undefined) record.status = "open";
    if (record.priority === undefined) record.priority = "normal";
  }
  if (resource === "activities" && record.occurred_at === undefined) record.occurred_at = now;
  if (resource === "deals" && record.stage && ["won", "lost"].includes(String(record.stage))) record.closed_at = now;
  if (resource === "tasks" && record.status === "completed") record.completed_at = now;

  const columns = Object.keys(record);
  const placeholders = columns.map(() => "?").join(", ");
  const values = columns.map((column) => record[column]);
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO ${resource} (${columns.join(", ")}) VALUES (${placeholders})`
    ).bind(...values),
    c.env.DB.prepare(
      "INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), identity.email, `crm.${resource}.created`,
      resource, id, JSON.stringify({ fields: columns.filter((field) => !["created_by"].includes(field)) }), now)
  ]);
  return c.json({ id, resource, status: "created" }, 201);
});

app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((error, c) => {
  console.error("Revenue OS API error", error.message);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
