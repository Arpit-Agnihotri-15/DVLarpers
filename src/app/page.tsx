import { intentProvider } from "../services/intent-provider";
import Assistant from "../components/Assistant";
export const dynamic = "force-dynamic";
export default function Page() {
  return <Assistant cloud={false} intentAvailable={intentProvider()} />;
}
