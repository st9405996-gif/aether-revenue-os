import { Hono } from "hono";
import { jwtVerify, createRemoteJWKSet } from "jose";

interface Env {
  DB: D1Database;
  CF_ACCESS_TEAM_DOMAIN: string;
  CF_ACCESS_AUD: string;
  ALLOWED_EMAILS: string;
}

type Identity = { email: string };

type AppEnv = { Bindings: Env; Variables: { identity: Identity } };

const app = new Hono<AppEnv>();

function jsonError(message: string, status: 400 | 401 | 403 | 404 | 500 | 503) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}

app.get("/health", (c) => c.json({ status: "ok", service: "aether-revenue-os-api" }));

app.use("/api/*", async (c, next) => {
  const teamDomain = c.env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const audience = c.env.CF_ACCESS_AUD?.trim();
  const allowlist = (c.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (!teamDomain || !audience || allowlist.length === 0) {
    return jsonError("Access is not configured.", 503);
  }

  const token = c.req.header("Cf-Access-Jwt-Assertion");
  if (!token) return jsonError("Authentication required.", 401);

  try {
    const jwks = createRemoteJWKSet(
      new URL(`https://${teamDomain}/cdn-cgi/access/certs`)
    );
    const { payload } = await jwtVerify(token, jwks, { audience, issuer: `https://${teamDomain}` });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || !allowlist.includes(email)) {
      return jsonError("This account is not allowed to access Revenue OS.", 403);
    }
    c.set("identity", { email });
    await next();
  } catch {
    return jsonError("Invalid or expired access session.", 401);
  }
});

app.get("/api/me", (c) => c.json({ email: c.get("identity").email }));

app.get("/api/approvals", async (c) => {
  const result = await c.env.DB.prepare(
    "SELECT id, action_type, target_type, target_id, summary, status, requested_by, created_at, reviewed_at FROM approvals ORDER BY created_at DESC LIMIT 100"
  ).all();
  return c.json({ approvals: result.results ?? [] });
});

app.post("/api/approvals", async (c) => {
  const body = await c.req.json<{
    actionType?: string;
    targetType?: string;
    targetId?: string;
    summary?: string;
  }>().catch(() => null);

  if (
    !body ||
    typeof body.actionType !== "string" ||
    typeof body.targetType !== "string" ||
    typeof body.summary !== "string" ||
    !body.actionType.trim() ||
    !body.targetType.trim() ||
    !body.summary.trim() ||
    (body.targetId !== undefined && typeof body.targetId !== "string")
  ) {
    return jsonError("Valid actionType, targetType and summary are required.", 400);
  }

  const id = crypto.randomUUID();
  const email = c.get("identity").email;
  const now = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO approvals (id, action_type, target_type, target_id, summary, status, requested_by, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)"
    ).bind(id, body.actionType.trim().slice(0, 80), body.targetType.trim().slice(0, 80), body.targetId?.slice(0, 200) ?? null, body.summary.trim().slice(0, 1000), email, now),
    c.env.DB.prepare(
      "INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'approval.requested', 'approval', ?, ?, ?)"
    ).bind(crypto.randomUUID(), email, id, JSON.stringify({ actionType: body.actionType.trim().slice(0, 80) }), now)
  ]);

  return c.json({ approval: { id, status: "pending" } }, 201);
});

app.get("/api/activity", async (c) => {
  const result = await c.env.DB.prepare(
    "SELECT id, actor_email, action, target_type, target_id, details_json, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100"
  ).all();
  return c.json({ activity: result.results ?? [] });
});

app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((error, c) => {
  console.error("Revenue OS API error", error.message);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
