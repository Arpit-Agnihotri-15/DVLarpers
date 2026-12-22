// Experimental browser APIs are kept behind feature detection. A local-only
// request never silently falls back to an online speech service.
export type SpeechPack =
  "available" | "downloadable" | "downloading" | "unavailable";
export type Recognition = {
  lang: string;
  processLocally?: boolean;
  start(): void;
  abort(): void;
  onstart(): void;
  onerror(event?: { error?: string }): void;
  onend(): void;
  onresult(e: {
    resultIndex?: number;
    results: { transcript: string }[][];
  }): void;
};
type PackOptions = { langs: string[]; processLocally: true };
type Engine = {
  new (): Recognition;
  available?(options: PackOptions): Promise<SpeechPack>;
  install?(options: PackOptions): Promise<boolean>;
};
export function recognitionEngine() {
  const w = window as Window & {
    SpeechRecognition?: Engine;
    webkitSpeechRecognition?: Engine;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}
export const speechLanguage = (h: boolean) => (h ? "hi-IN" : "en-IN");
const options = (h: boolean): PackOptions => ({
  langs: [speechLanguage(h)],
  processLocally: true,
});

export async function checkSpeechPack(h: boolean): Promise<SpeechPack> {
  const engine = recognitionEngine();
  if (!engine?.available || !("processLocally" in engine.prototype))
    return "unavailable";
  try {
    return await engine.available(options(h));
  } catch {
    return "unavailable";
  }
}
export async function installSpeechPack(h: boolean): Promise<boolean> {
  const engine = recognitionEngine();
  if (!engine?.install || !("processLocally" in engine.prototype)) return false;
  try {
    return await engine.install(options(h));
  } catch {
    return false;
  }
}
