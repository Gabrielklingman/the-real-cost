import { NextResponse } from "next/server";

export const CONFIG = {
  instance: process.env.NCB_INSTANCE,
  dataApiUrl: process.env.NCB_DATA_API_URL,
  authApiUrl: process.env.NCB_AUTH_API_URL,
};

export function extractAuthCookies(cookieHeader) {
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

export async function getSessionUser(cookieHeader) {
  const authCookies = extractAuthCookies(cookieHeader);
  if (!authCookies) return null;
  const url = `${CONFIG.authApiUrl}/get-session?Instance=${CONFIG.instance}`;
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Database-Instance": CONFIG.instance,
        Cookie: authCookies,
      },
    });
    if (res.ok) {
      const data = await res.json();
      return data.user || null;
    }
  } catch {}
  return null;
}

export async function proxyToNCB(req, path, body) {
  const searchParams = new URLSearchParams();
  searchParams.set("Instance", CONFIG.instance);
  req.nextUrl.searchParams.forEach((val, key) => {
    if (key !== "Instance") searchParams.append(key, val);
  });
  const url = `${CONFIG.dataApiUrl}/${path}?${searchParams.toString()}`;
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
  return new NextResponse(data, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
