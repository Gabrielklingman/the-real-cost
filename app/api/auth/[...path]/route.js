import { NextResponse } from "next/server";

const CONFIG = {
  instance: process.env.NCB_INSTANCE,
  apiUrl: process.env.NCB_AUTH_API_URL,
};

function extractAuthCookies(cookieHeader) {
  if (!cookieHeader) return "";
  return cookieHeader
    .split(";")
    .map((c) => c.trim())
    .filter(
      (c) =>
        c.startsWith("better-auth.session_token=") ||
        c.startsWith("better-auth.session_data=")
    )
    .join("; ");
}

function transformSetCookieForLocalhost(cookie) {
  const parts = cookie.split(";");
  let nameValue = parts[0].trim();
  if (nameValue.startsWith("__Secure-better-auth.")) {
    nameValue = nameValue.replace("__Secure-", "");
  } else if (nameValue.startsWith("__Host-better-auth.")) {
    nameValue = nameValue.replace("__Host-", "");
  }
  const attrs = parts
    .slice(1)
    .map((a) => a.trim())
    .filter((a) => {
      const l = a.toLowerCase();
      return (
        !l.startsWith("domain=") &&
        !l.startsWith("secure") &&
        !l.startsWith("samesite=")
      );
    });
  attrs.push("SameSite=Lax");
  return [nameValue, ...attrs].join("; ");
}

async function handleSignOut(req) {
  const response = new NextResponse(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
  try {
    const searchParams = new URLSearchParams();
    searchParams.set("Instance", CONFIG.instance);
    const url = `${CONFIG.apiUrl}/sign-out?${searchParams.toString()}`;
    const origin = req.headers.get("origin") || req.nextUrl.origin;
    const authCookies = extractAuthCookies(req.headers.get("cookie") || "");
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Database-Instance": CONFIG.instance,
        Cookie: authCookies,
        Origin: origin,
      },
      body: "{}",
    });
    const cookies = res.headers.getSetCookie?.() || [];
    for (const cookie of cookies) {
      response.headers.append(
        "Set-Cookie",
        transformSetCookieForLocalhost(cookie)
      );
    }
  } catch {}
  for (const name of [
    "better-auth.session_token",
    "better-auth.session_data",
  ]) {
    response.headers.append(
      "Set-Cookie",
      `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`
    );
  }
  return response;
}

async function proxy(req, path, body) {
  const searchParams = new URLSearchParams();
  searchParams.set("Instance", CONFIG.instance);
  const url = `${CONFIG.apiUrl}/${path}?${searchParams.toString()}`;
  const origin = req.headers.get("origin") || req.nextUrl.origin;
  const authCookies = extractAuthCookies(req.headers.get("cookie") || "");
  const res = await fetch(url, {
    method: req.method,
    headers: {
      "Content-Type": "application/json",
      "X-Database-Instance": CONFIG.instance,
      Cookie: authCookies,
      Origin: origin,
    },
    body: body || undefined,
  });
  const data = await res.text();
  const response = new NextResponse(data, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
  const cookies = res.headers.getSetCookie?.() || [];
  for (const cookie of cookies) {
    response.headers.append(
      "Set-Cookie",
      transformSetCookieForLocalhost(cookie)
    );
  }
  return response;
}

export async function GET(req, { params }) {
  const { path } = await params;
  return proxy(req, path.join("/"));
}

export async function POST(req, { params }) {
  const { path } = await params;
  const pathStr = path.join("/");
  if (pathStr === "sign-out") return handleSignOut(req);
  return proxy(req, pathStr, await req.text());
}
