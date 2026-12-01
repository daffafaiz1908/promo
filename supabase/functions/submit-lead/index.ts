declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => unknown;
  env: { get: (name: string) => string | undefined };
};

const CLUSTERS = new Set([
  "Uptown Park",
  "Centronia Residence",
  "Spring Residence",
  "Saffron Apartment",
]);

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function corsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    Vary: "Origin",
  };

  if (allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function requiredString(value: unknown, maxLength: number) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : "";
}

function readSecretKey() {
  const legacyServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacyServiceRoleKey) return legacyServiceRoleKey;

  const rawSecretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!rawSecretKeys) return undefined;

  try {
    const secretKeys = JSON.parse(rawSecretKeys) as Record<string, unknown>;
    const preferred = secretKeys.default ?? secretKeys.service_role ?? secretKeys.secret ?? secretKeys.sb_secret;
    if (typeof preferred === "string" && preferred.length > 0) return preferred;
    return Object.values(secretKeys).find((value): value is string => typeof value === "string" && value.length > 0);
  } catch {
    return undefined;
  }
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405, cors);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400, cors);
  }

  const name = requiredString(body.name, 120);
  const email = requiredString(body.email, 150).toLowerCase();
  const phone = requiredString(body.phone_number ?? body.phone, 25);
  const cluster = requiredString(body.cluster ?? body.attr_1, 120);

  if (!name || !email || !phone || !cluster) {
    return json({ ok: false, error: "missing_required_fields" }, 400, cors);
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return json({ ok: false, error: "invalid_email" }, 400, cors);
  }

  if (!CLUSTERS.has(cluster)) {
    return json({ ok: false, error: "invalid_cluster" }, 400, cors);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = readSecretKey();

  if (!supabaseUrl || !serviceRoleKey) {
    return json({ ok: false, error: "supabase_not_configured" }, 500, cors);
  }

  const insertResponse = await fetch(`${supabaseUrl}/rest/v1/leads`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      name,
      email,
      phone,
      cluster,
      source: "sentul-city-promo",
    }),
  });

  if (!insertResponse.ok) {
    console.error("supabase_insert_failed", insertResponse.status, await insertResponse.text());
    return json({ ok: false, error: "insert_failed" }, 502, cors);
  }

  return json({ ok: true }, 200, cors);
});
