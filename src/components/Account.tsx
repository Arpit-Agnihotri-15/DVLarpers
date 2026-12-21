import { download } from "../services/download";
import { useState } from "react";
import {
  LockKeyhole,
  UserRound,
  LogOut,
  SlidersHorizontal,
} from "lucide-react";
export type Preferences = {
  auto: boolean;
  lang: "en" | "hi";
  rate: number;
  options?: import("./Preferences").Options;
};
export type Profile = {
  id: string;
  canDelete?: boolean;
  redirect?: string;
  username: string;
  name?: string;
  email?: string;
  google?: boolean;
  prefs?: Preferences;
};
export async function account(action: string, values: object = {}) {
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
  const [email, mail] = useState(false);
  const [create, change] = useState(true),
    [status, set] = useState(""),
    [busy, wait] = useState(false);

  async function submit(action: string, form?: FormData) {
    if (busy) return;
    wait(true);
    set("");
    try {
      const next = await account(
        action,
        form ? Object.fromEntries(form) : { preferences },
      );
      if (next?.redirect) {
        window.location.assign(next.redirect);
        return;
      }
      if (!next && ["register", "recover"].includes(action)) {
        set(
          t(
            "Check your email on this browser for a link if eligible.",
            "लिंक के लिए इसी ब्राउज़र में ईमेल जाँचें।",
          ),
        );
        return;
      }
      if (["rename", "password", "delete"].includes(action))
        set(t("Account updated.", "खाता अपडेट हुआ।"));
      if (action === "delete" && user) {
        try {
          for (const key of ["sj-options-", "sj-memory-"]) {
            localStorage.removeItem(key + user.id);
            sessionStorage.removeItem(key + user.id);
          }
        } catch {}
      }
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
          ? t("Check your account and password.", "नाम और पासवर्ड जाँचें।")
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
          <h2>{user.name || "@" + user.username}</h2>
          <p>{user.email}</p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit("rename", new FormData(e.currentTarget));
            }}
          >
            <label>
              {t("Display name", "प्रदर्शित नाम")}
              <input
                name="name"
                required
                maxLength={48}
                defaultValue={user.name}
              />
            </label>
            <button disabled={busy}>{t("Update name", "नाम बदलें")}</button>
          </form>
          <details>
            <summary>{t("Change password", "पासवर्ड बदलें")}</summary>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                submit("password", new FormData(e.currentTarget));
                e.currentTarget.reset();
              }}
            >
              <label>
                {t("New password (12–72 bytes)", "नया पासवर्ड (12–72 बाइट)")}
                <input
                  type="password"
                  autoComplete="new-password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={72}
                />
              </label>
              <button disabled={busy}>
                {t("Update password", "पासवर्ड बदलें")}
              </button>
            </form>
          </details>
          {user.canDelete && (
            <details>
              <summary>{t("Delete account", "खाता हटाएँ")}</summary>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("delete", new FormData(e.currentTarget));
                }}
              >
                <label>
                  {t(
                    "Type DELETE to permanently remove this account",
                    "खाता स्थायी रूप से हटाने के लिए DELETE लिखें",
                  )}
                  <input name="confirm" required pattern="DELETE" />
                </label>
                <button disabled={busy} className="danger">
                  {t("Permanently delete", "स्थायी रूप से हटाएँ")}
                </button>
              </form>
            </details>
          )}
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
            <button
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Download unencrypted account details and preferences?",
                      "खाता और पसंद बिना एन्क्रिप्शन डाउनलोड करें?",
                    ),
                  )
                )
                  download(
                    "sanjaya-profile.json",
                    JSON.stringify(
                      {
                        username: user.username,
                        email: user.email,
                        name: user.name,
                        preferences,
                      },
                      null,
                      2,
                    ),
                  );
              }}
            >
              {t("Export profile", "प्रोफ़ाइल डाउनलोड")}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Sign out all devices? Existing access tokens may remain valid until expiry.",
                      "सभी उपकरणों से साइन आउट करें?",
                    ),
                  )
                )
                  submit("logoutAll");
              }}
            >
              {t("Sign out everywhere", "सभी से साइन आउट")}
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
                onClick={() => {
                  change(v);
                  set("");
                }}
              >
                {v ? t("Create account", "खाता बनाएँ") : t("Sign in", "साइन इन")}
              </button>
            ))}
          </div>
          {process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true" && (
            <button disabled={busy} onClick={() => submit("google")}>
              {t("Continue with Google", "Google से जुड़ें")}
            </button>
          )}
          {process.env.NEXT_PUBLIC_EMAIL_AUTH === "true" && (
            <button disabled={busy} onClick={() => mail(!email)}>
              {email
                ? t("Use username", "नाम से जुड़ें")
                : t("Use email", "ईमेल से जुड़ें")}
            </button>
          )}
          <p>
            {email
              ? t(
                  "Use a verified email for password recovery.",
                  "पासवर्ड के लिए सत्यापित ईमेल दें।",
                )
              : t(
                  "Use a nickname. No email or phone number needed. Keep your password safe as email recovery is unavailable.",
                  "उपनाम चुनें। ईमेल या नंबर नहीं चाहिए। पासवर्ड सहेजें क्योंकि ईमेल से पुनर्प्राप्ति उपलब्ध नहीं है।",
                )}
          </p>
          <form
            key={String(create) + email}
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) === "recover"
                  ? "recover"
                  : create
                    ? "register"
                    : "login",
                new FormData(e.currentTarget),
              );
            }}
          >
            {email ? (
              <label>
                {t("Email", "ईमेल")}
                <input
                  type="email"
                  required
                  name="email"
                  autoComplete="email"
                />
              </label>
            ) : (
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
            )}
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
            {email && !create && (
              <button disabled={busy} value="recover" formNoValidate>
                {t("Send reset link", "रीसेट लिंक भेजें")}
              </button>
            )}
          </form>
        </>
      )}
      <p role="status">{busy ? t("Please wait…", "प्रतीक्षा करें…") : status}</p>
    </section>
  );
}
