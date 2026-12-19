import { useState, useEffect } from "react";
import {
  LockKeyhole,
  UserRound,
  LogOut,
  SlidersHorizontal,
} from "lucide-react";
export type Preferences = { auto: boolean; lang: "en" | "hi"; rate: number };
export type Profile = { username: string; prefs?: Preferences };
export async function account(action: string, values: {} = {}) {
  const r = await fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...values }),
    cache: "no-store",
  });
  if (!r.ok) throw Error(String(r.status));
  return (await r.json()).profile as Profile | null;
}
export default function Account({
  h,
  user,
  update,
  preferences,
  apply,
}: {
  h: boolean;
  user: Profile | null;
  update: (u: Profile | null) => void;
  preferences: Preferences;
  apply: (p: Preferences) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [create, change] = useState(true),
    [status, set] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => set(""), [create]);
  async function submit(action: string, form?: FormData) {
    if (busy) return;
    wait(true);
    set("");
    try {
      const next = await account(
        action,
        form ? Object.fromEntries(form) : { preferences },
      );
      update(next);
      if (action === "logout")
        set(
          t(
            "Signed out. Your scan has been cleared.",
            "साइन आउट हुआ। जाँच हटा दी गई।",
          ),
        );
      if (action === "preferences")
        set(t("Preferences saved.", "पसंद सहेजी गई।"));
      if (action === "login" && next?.prefs) apply(next.prefs);
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      set(
        code === "401"
          ? t("Check your username and password.", "नाम और पासवर्ड जाँचें।")
          : code === "409"
            ? t("Try a different username.", "दूसरा नाम चुनें।")
            : code === "429"
              ? t(
                  "Too many attempts. Wait a minute.",
                  "एक मिनट बाद फिर कोशिश करें।",
                )
              : code === "400"
                ? t(
                    "Check the username and password requirements.",
                    "नाम और पासवर्ड की शर्तें जाँचें।",
                  )
                : t(
                    "Account service unavailable. Please retry.",
                    "खाता सेवा उपलब्ध नहीं है। फिर कोशिश करें।",
                  ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel account">
      <span className="badge">
        <UserRound />
      </span>
      {user ? (
        <>
          <h2>@{user.username}</h2>
          <p>
            {t(
              "Save your language, voice speed and speech preference across devices. Photos and results are excluded.",
              "भाषा, आवाज़ की गति और बोलने की पसंद सहेजें। फ़ोटो और परिणाम शामिल नहीं हैं।",
            )}
          </p>
          <div className="row">
            <button
              disabled={busy}
              className="primary"
              onClick={() => submit("preferences")}
            >
              <SlidersHorizontal />
              {t("Save preferences", "पसंद सहेजें")}
            </button>
            <button disabled={busy} onClick={() => submit("logout")}>
              <LogOut />
              {t("Sign out", "साइन आउट")}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="row">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                disabled={busy}
                aria-pressed={create === v}
                onClick={() => change(v)}
              >
                {v ? t("Create account", "खाता बनाएँ") : t("Sign in", "साइन इन")}
              </button>
            ))}
          </div>
          <p>
            {t(
              "Use a nickname. No email or phone number needed. Keep your password safe as email recovery is unavailable.",
              "उपनाम चुनें। ईमेल या नंबर नहीं चाहिए। पासवर्ड सहेजें क्योंकि ईमेल से पुनर्प्राप्ति उपलब्ध नहीं है।",
            )}
          </p>
          <form
            key={String(create)}
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                create ? "register" : "login",
                new FormData(e.currentTarget),
              );
            }}
          >
            <label>
              {t("Username", "उपयोगकर्ता नाम")}
              <input
                required
                autoComplete="username"
                name="username"
                pattern="[a-zA-Z][a-zA-Z0-9_]{3,23}"
                maxLength={24}
                autoCapitalize="none"
                aria-describedby="hint"
              />
              <small id="hint">
                {t(
                  "4–24 letters, numbers or underscores. Start with a letter.",
                  "4–24 अंग्रेज़ी अक्षर, अंक या अंडरस्कोर। अक्षर से शुरू करें।",
                )}
              </small>
            </label>
            <label>
              {t("Password", "पासवर्ड")}
              <input
                type="password"
                required
                name="password"
                minLength={12}
                maxLength={72}
                autoComplete={create ? "new-password" : "current-password"}
              />
              <small>
                {t(
                  "At least 12 characters, up to 72 bytes.",
                  "कम से कम 12 वर्ण, अधिकतम 72 बाइट।",
                )}
              </small>
            </label>
            <button className="primary" disabled={busy}>
              <LockKeyhole />
              {create
                ? t("Create my account", "मेरा खाता बनाएँ")
                : t("Sign me in", "साइन इन करें")}
            </button>
          </form>
        </>
      )}
      <p role="status">{busy ? t("Please wait…", "प्रतीक्षा करें…") : status}</p>
    </section>
  );
}
