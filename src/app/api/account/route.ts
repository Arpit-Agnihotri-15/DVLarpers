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
const options = z.object({
  theme: z.enum(["system", "dark", "light"]),
  size: z.enum(["small", "normal", "large", "xl"]),
  interaction: z.enum(["touch", "voice", "both"]),
  contrast: z.boolean(),
  simple: z.boolean(),
  reader: z.boolean(),
  motion: z.boolean(),
  large: z.boolean(),
  focus: z.boolean(),
  prompt: z.boolean(),
  spoken: z.enum(["match", "en", "hi"]),
  pitch: z.number().min(0.6).max(1.5),
  brief: z.boolean(),
  front: z.boolean(),
  quality: z.union([z.literal(960), z.literal(1600), z.literal(2400)]),
  instructions: z.boolean(),
  storage: z.enum(["session", "local"]),
  shortcuts: z
    .array(
      z.enum(["scene", "text", "objects", "voice", "sos", "live", "tools"]),
    )
    .max(7),
});
const prefs = z.object({
  options: options.optional(),
  lang: z.enum(["en", "hi"]),
  auto: z.boolean(),
  rate: z.number().min(0.6).max(1.6),
});
export async function GET(req: Request) {
  return serve(req, true);
}
export async function POST(req: Request) {
  return serve(req, false);
}
async function serve(req: Request, callback: boolean) {
  if (!url || !key) return respond(503);
  if (
    !callback &&
    req.headers.get("origin") !== new URL(req.url).origin &&
    req.headers.get("origin") !== "https://" + req.headers.get("host")
  )
    return respond(403);
  if (
    !callback &&
    (!req.headers.get("content-type")?.startsWith("application/json") ||
      !req.headers.get("content-length") ||
      Number(req.headers.get("content-length")) > 2500)
  )
    return respond(400);
  const jar = await cookies();
  const memory = new Map<string, string>();
  const origin = new URL(req.url).origin;
  const redirectTo = origin + "/api/account";
  const client = createClient(url, key, {
    auth: {
      persistSession: true,
      flowType: "pkce",
      storage: {
        getItem: (k) =>
          k.endsWith("-code-verifier")
            ? jar.get("sj-code")?.value || null
            : memory.get(k) || null,
        setItem: (k, v) => {
          memory.set(k, v);
          if (k.endsWith("-code-verifier"))
            jar.set("sj-code", v, {
              httpOnly: true,
              sameSite: "lax",
              secure: origin.startsWith("https:"),
              maxAge: 3600,
              path: "/",
            });
        },
        removeItem: (k) => {
          memory.delete(k);
          if (k.endsWith("-code-verifier")) jar.delete("sj-code");
        },
      },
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
    id: string;
    email?: string;
    user_metadata: Record<string, unknown>;
  }) {
    return respond(200, {
      id: user.id,
      name: z.string().max(48).safeParse(user.user_metadata.display_name).data,
      email: user.email?.endsWith("@accounts.sanjaya.invalid")
        ? undefined
        : user.email,
      canDelete: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      username: user.email?.split("@")[0],
      prefs: prefs.safeParse(user.user_metadata.preferences).data,
    });
  }
  try {
    if (callback) {
      const code = new URL(req.url).searchParams.get("code");
      if (code && jar.has("sj-code")) {
        const { data } = await client.auth.exchangeCodeForSession(code);
        if (data.session) {
          set(data.session.access_token, data.session.refresh_token);
          return Response.redirect(origin + "/?auth=ok", 303);
        }
      }
      return Response.redirect(origin + "/?auth=expired", 303);
    }
    const body = await req.json();
    const action = body?.action;
    if (action === "google" && process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true") {
      const { data } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      return data.url ? respond(200, { redirect: data.url }) : respond(503);
    }
    if (action === "register" || action === "login" || action === "recover") {
      const input = credentials.safeParse(body);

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
      if (body.email && process.env.NEXT_PUBLIC_EMAIL_AUTH === "true") {
        const email = z.email().safeParse(body.email).data;
        if (!email || email.endsWith(".invalid")) return respond(400);
        if (action === "recover") {
          await client.auth.resetPasswordForEmail(email, { redirectTo });
          return respond(202);
        }
        const password = credentials.shape.password.safeParse(
          body.password,
        ).data;
        if (!password) return respond(400);
        const result =
          action === "register"
            ? await client.auth.signUp({
                email,
                password,
                options: { emailRedirectTo: redirectTo },
              })
            : await client.auth.signInWithPassword({ email, password });
        if (result.error)
          return respond(result.error.status === 429 ? 429 : 401);
        if (!result.data.session || !result.data.user) return respond(202);
        set(
          result.data.session.access_token,
          result.data.session.refresh_token,
        );
        return profile(result.data.user);
      }
      if (!input.success || action === "recover") return respond(400);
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
    if (!refresh)
      return respond(action === "session" || action === "logout" ? 200 : 401);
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
    if (action === "logoutAll") {
      const out = await client.auth.signOut({ scope: "global" });
      if (out.error) return respond(503);
      clear();
      return respond(200);
    }
    if (action === "logout") {
      await client.auth.signOut({ scope: "local" });
      return respond(200);
    }
    if (access !== data.session.access_token)
      set(data.session.access_token, data.session.refresh_token);
    if (action === "rename" || action === "password") {
      const field =
        action === "rename"
          ? z.string().trim().min(1).max(48).safeParse(body.name).data
          : credentials.shape.password.safeParse(body.password).data;
      if (!field) return respond(400);
      const result = await client.auth.updateUser(
        action === "rename"
          ? { data: { display_name: field } }
          : { password: field },
      );
      return result.error ? respond(400) : profile(result.data.user);
    }
    if (
      action === "delete" &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      body.confirm === "DELETE"
    ) {
      const verified = await client.auth.getUser();
      if (!verified.data.user) return respond(401);
      const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      if ((await admin.auth.admin.deleteUser(verified.data.user.id)).error)
        return respond(503);
      clear();
      return respond(200);
    }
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
