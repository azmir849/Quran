export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new Response("Forbidden", { status: 403 });
  }
  const clientId = process.env.QURAN_CLIENT_ID;
  const clientSecret = process.env.QURAN_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return new Response("Missing credentials", { status: 400 });
  }
  const base = process.env.QURAN_AUTH_BASE_URL || "https://oauth2.quran.foundation";
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const body = new URLSearchParams({ grant_type: "client_credentials", scope: "content" }).toString();
  const res = await fetch(`${base}/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body
  });
  if (!res.ok) {
    return new Response(`Upstream error ${res.status}`, { status: res.status });
  }
  const json = await res.json();
  return Response.json({ access_token: json.access_token, expires_in: json.expires_in });
}
