import Assistant from "../components/Assistant";
export const dynamic = "force-dynamic";
export default function Page() {
  return <Assistant cloud={Boolean(process.env.GEMINI_API_KEY)} />;
}
