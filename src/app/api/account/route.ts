import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { z } from "zod";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const limits = new Map<string, { end: number; n: number }>();
const respond = (status: number, profile: unknown = null) =>
  Response.json(
    { profile },
    { status, headers: { "Cache-Control": "no-store" } },
  );
const credentials = z.object({
  username: z
    .string()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_]{3,23}$/),
  password: z
    .string()
    .min(12)
    .refine((v) => Buffer.byteLength(v) <= 72),
});
const prefs = z.object({
  lang: z.enum(["en", "hi"]),
  auto: z.boolean(),
  rate: z.number().min(0.6).max(1.6),
});
export async function POST(req: Request) {
  if (!url || !key) return respond(503);
  if (
    req.headers.get("origin") !== new URL(req.url).origin &&
    req.headers.get("origin") !== "https://" + req.headers.get("host")
  )
    return respond(403);
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    !req.headers.get("content-length") ||
    Number(req.headers.get("content-length")) > 1500
  )
    return respond(400);
  const jar = await cookies();
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
    },
  });
  function clear() {
    jar.delete("sj-access");
    jar.delete("sj-refresh");
  }
  function set(access: string, refresh: string) {
    const opts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "strict" as const,
    };
    jar.set("sj-access", access, { ...opts, maxAge: 3500 });
    jar.set("sj-refresh", refresh, { ...opts, maxAge: 604800 });
  }
  function profile(user: {
    email?: string;
    user_metadata: Record<string, unknown>;
  }) {
    return respond(200, {
      username: user.email?.split("@")[0],
      prefs: prefs.safeParse(user.user_metadata.preferences).data,
    });
  }
  try {
    const body = await req.json();
    const action = body?.action;
    if (action === "register" || action === "login") {
      const input = credentials.safeParse(body);
      if (!input.success) return respond(400);
      const now = Date.now();
      for (const [id, v] of limits) if (v.end < now) limits.delete(id);
      const ip = (
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local"
      ).slice(0, 64);
      const stat = limits.get(ip) || { end: now + 60000, n: 0 };
      limits.set(ip, stat);
      if (++stat.n > 10 || limits.size > 2000) return respond(429);
      const { username, password } = input.data;
      if (action === "register") {
        const reg = await fetch(url + "/functions/v1/register-sanjaya", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + process.env.SUPABASE_FUNCTION_JWT,
            "x-registration": process.env.SANJAYA_REGISTRATION_KEY || "",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ username, password }),
          signal: AbortSignal.timeout(12000),
        });
        if (!reg.ok) return respond(reg.status === 409 ? 409 : 503);
      }
      const { data, error } = await client.auth.signInWithPassword({
        email: username + "@accounts.sanjaya.invalid",
        password,
      });
      if (error || !data.session) return respond(401);
      set(data.session.access_token, data.session.refresh_token);
      return profile(data.user);
    }
    const refresh = jar.get("sj-refresh")?.value;
    const access = jar.get("sj-access")?.value;
    if (action === "logout") clear();
    if (!refresh) return respond(200);
    const { data, error } = access
      ? await client.auth.setSession({
          access_token: access,
          refresh_token: refresh,
        })
      : await client.auth.refreshSession({ refresh_token: refresh });
    if (error || !data.user || !data.session) {
      clear();
      return respond(401);
    }
    if (action === "logout") {
      await client.auth.signOut({ scope: "local" });
      return respond(200);
    }
    if (access !== data.session.access_token)
      set(data.session.access_token, data.session.refresh_token);
    if (action === "preferences") {
      const parsed = prefs.safeParse(body.preferences);
      if (!parsed.success) return respond(400);
      const update = await client.auth.updateUser({
        data: { preferences: parsed.data },
      });
      if (update.error) return respond(503);
      return profile(update.data.user);
    }
    return action === "session" ? profile(data.user) : respond(400);
  } catch {
    return respond(503);
  }
}
