import { NextRequest } from "next/server";

const ALLOWED_HOSTS = [/\.quranicaudio\.com$/i, /\.quran\.com$/i];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const target = searchParams.get("url");
  console.log(`Audio proxy requested for URL: ${target}`);
  
  if (!target) return new Response("Missing url", { status: 400 });
  let u: URL;
  try {
    u = new URL(target);
  } catch {
    console.error(`Invalid URL format: ${target}`);
    return new Response("Invalid url", { status: 400 });
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    console.error(`Protocol not allowed: ${u.protocol}`);
    return new Response("Protocol not allowed", { status: 400 });
  }
  const hostAllowed = ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  if (!hostAllowed) {
    console.error(`Host not allowed: ${u.hostname}`);
    return new Response("Host not allowed", { status: 403 });
  }
  
  console.log(`Proxying audio from: ${target}`);
  
  try {
    const range = req.headers.get("range") || undefined;
    console.log(`Fetching with range: ${range}`);
    
    const upstream = await fetch(u.toString(), {
      method: "GET",
      headers: range ? { Range: range } : undefined,
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(10000),
    });
    
    console.log(`Upstream response: status=${upstream.status}, content-type=${upstream.headers.get("content-type")}`);
    
    // Check if we got a valid audio response
    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.includes("audio") && upstream.status !== 206) {
      console.warn(`Invalid content type for audio: ${contentType}`);
      return new Response("Invalid audio content", { status: 502 });
    }
    
    const headers = new Headers();
    const ct = contentType || "audio/mpeg";
    headers.set("Content-Type", ct);
    const acceptRanges = upstream.headers.get("accept-ranges");
    if (acceptRanges) headers.set("Accept-Ranges", acceptRanges);
    const cl = upstream.headers.get("content-length");
    if (cl) headers.set("Content-Length", cl);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);
    headers.set("Cache-Control", "public, max-age=86400, immutable");
    
    console.log(`Audio proxy successful: status=${upstream.status}, content-type=${ct}`);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    console.error(`Audio proxy error for ${target}:`, error);
    return new Response("Failed to fetch audio", { status: 502 });
  }
}
