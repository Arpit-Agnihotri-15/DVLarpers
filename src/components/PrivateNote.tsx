import { useState } from "react";
import type { Note } from "./Memory";
async function derive(pass: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
function encode(b: Uint8Array) {
  let s = "";
  for (let i = 0; i < b.length; i += 8192)
    s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
export function PrivateNote({
  note,
  h,
  lock,
  play,
}: {
  note: Note;
  h: boolean;
  lock: (n: Note) => void;
  play: (s: string) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [open, reveal] = useState<Note | null>(null),
    [busy, wait] = useState(false),
    [message, status] = useState("");
  async function run(form: HTMLFormElement) {
    const pass = String(new FormData(form).get("pass"));
    if (busy) return;
    wait(true);
    status("");
    form.reset();
    try {
      if (note.sealed) {
        const bytes = Uint8Array.from(atob(note.text), (c) => c.charCodeAt(0));
        const key = await derive(pass, bytes.slice(0, 16));
        const data = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: bytes.slice(16, 28) },
          key,
          bytes.slice(28),
        );
        reveal(JSON.parse(new TextDecoder().decode(data)));
      } else {
        const salt = crypto.getRandomValues(new Uint8Array(16)),
          iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await derive(pass, salt);
        const data = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          new TextEncoder().encode(JSON.stringify(note)),
        );
        const bytes = new Uint8Array(data.byteLength + 28);
        bytes.set(salt);
        bytes.set(iv, 16);
        bytes.set(new Uint8Array(data), 28);
        lock({ title: "🔒", sealed: true, text: encode(bytes) });
      }
    } catch {
      status(
        t(
          "Could not open or protect this note. Check the passphrase.",
          "नोट नहीं खुला या सुरक्षित नहीं हुआ। पासफ़्रेज़ जाँचें।",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details
      open={note.sealed || undefined}
      onToggle={(e) => {
        if (!e.currentTarget.open) reveal(null);
      }}
    >
      <summary>
        {note.sealed
          ? t("Locked note", "लॉक नोट")
          : t("Protect this note", "नोट सुरक्षित करें")}
      </summary>
      {open ? (
        <>
          <h3>{open.title}</h3>
          <p className="result">{open.text}</p>
          <div className="row">
            <button onClick={() => play(open.text)}>{t("Listen", "सुनें")}</button>
            <button onClick={() => reveal(null)}>
              {t("Lock again", "फिर लॉक करें")}
            </button>
          </div>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void run(e.currentTarget);
          }}
        >
          <p>
            {t(
              "Use a separate passphrase of 12 or more characters. Lost passphrases cannot be recovered. This protects only the saved copy. Clear the last scan separately.",
              "12 या अधिक वर्ण का अलग पासफ़्रेज़ रखें। खोने पर वापस नहीं मिलता। केवल सहेजी प्रति सुरक्षित है। पिछली जाँच अलग हटाएँ।",
            )}
          </p>
          <label>
            {t("Note passphrase", "नोट पासफ़्रेज़")}
            <input
              type="password"
              minLength={12}
              maxLength={256}
              required
              name="pass"
              autoComplete="off"
            />
          </label>
          <button disabled={busy}>
            {note.sealed ? t("Unlock", "खोलें") : t("Lock note", "लॉक करें")}
          </button>
          <p role="status">{message}</p>
        </form>
      )}
    </details>
  );
}
