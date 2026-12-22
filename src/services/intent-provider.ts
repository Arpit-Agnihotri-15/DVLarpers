// Only return a public provider name. Credentials stay in the server runtime.
export function intentProvider() {
  if (process.env.SANJAYA_ENABLE_CLOUD_INTENT !== "true") return null;
  const provider = process.env.SANJAYA_INTENT_PROVIDER || "anthropic";
  if (
    provider === "cloudflare" &&
    /^[0-9a-f]{32}$/i.test(process.env.CLOUDFLARE_ACCOUNT_ID || "") &&
    process.env.CLOUDFLARE_AI_TOKEN?.trim()
  )
    return "cloudflare";
  if (provider === "anthropic" && process.env.ANTHROPIC_API_KEY)
    return "anthropic";
  return null;
}
