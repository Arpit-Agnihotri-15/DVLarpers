import Assistant from "../components/Assistant";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Assistant
      cloud={false}
      intentAvailable={
        process.env.SANJAYA_ENABLE_CLOUD_INTENT === "true" &&
        !!process.env.ANTHROPIC_API_KEY
      }
    />
  );
}
