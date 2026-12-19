import { z } from "zod";
import sharp from "sharp";
import { analyze } from "../../../services/provider";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export const maxDuration = 45;
const limit = 4_000_000;
const failure = (status: number) =>
  Response.json(
    { error: status },
    { status, headers: { "Cache-Control": "no-store" } },
  );
let active = 0,
  windowStart = 0,
  count = 0;
async function processFile(req: Request, signal: AbortSignal) {
  let jpeg: Buffer, mode: "scene" | "text";
  try {
    const reader = req.body!.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      if (done) break;
      if ((size += value.length) > limit + 16384) {
        await reader.cancel();
        return failure(413);
      }
      chunks.push(value);
    }
    const form = await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": req.headers.get("content-type")! },
    }).formData();
    const file = form.get("image");
    mode = z.enum(["text", "scene"]).parse(form.get("mode"));
    if (!(file instanceof File) || Array.from(form.keys()).length !== 2)
      return failure(400);
    if (file.size > limit) return failure(413);
    const input = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 25000000,
      failOn: "warning",
    });
    const meta = await input.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format) ||
      file.type !== "image/" + meta.format ||
      (meta.pages ?? 1) > 1
    )
      return failure(415);
    const normalized = input
      .rotate()
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true });
    jpeg = await (
      mode === "text" && meta.format === "png"
        ? normalized.png()
        : normalized.jpeg({ quality: 95 })
    ).toBuffer();
  } catch {
    return failure(400);
  }
  return Response.json(
    await analyze(
      jpeg,
      mode,
      signal,
      req.headers.get("x-cloud-consent") === "gemini",
    ),
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && URL.parse(origin)?.host !== req.headers.get("host"))
  )
    return failure(403);
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data;"))
    return failure(415);
  if (Number(req.headers.get("content-length")) > limit + 16384)
    return failure(413);
  if (Date.now() - windowStart > 60000) {
    windowStart = Date.now();
    count = 0;
  }
  if (++count > 40 || active >= 3) return failure(429);
  if (req.headers.get("x-cloud-consent") === "gemini") {
    const token = (await cookies()).get("sj-access")?.value;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!token || !url || !key) return failure(401);
    const auth = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }).auth;
    const { data, error } = await auth.getUser(token);
    if (error || !data.user?.email?.endsWith("@accounts.sanjaya.invalid"))
      return failure(401);
  }
  active++;
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(35000)]);
  try {
    return await Promise.race([
      processFile(req, signal).finally(() => active--),
      new Promise<Response>((resolve) =>
        signal.addEventListener("abort", () => resolve(failure(504)), {
          once: true,
        }),
      ),
    ]);
  } catch {
    return failure(503);
  }
}
