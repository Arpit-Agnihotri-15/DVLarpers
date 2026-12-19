import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const auth = url && key ? createClient(url, key).auth : null;
export default function Account({ h }: { h: boolean }) {
  const t = (a: string, b: string) => (h ? b : a);
  const [logged, inSession] = useState(false),
    [status, set] = useState(""),
    [mode, change] = useState("login");
  useEffect(() => {
    const sub = auth?.onAuthStateChange((event, session) => {
      inSession(!!session);
      if (event === "PASSWORD_RECOVERY") change("change");
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  if (!auth)
    return (
      <p>
        {t("Guest mode • No account needed.", "अतिथि मोड • खाता आवश्यक नहीं है।")}
      </p>
    );
  async function submit(action: string, form?: FormData) {
    if (!auth) return;
    const email = String(form?.get("email")),
      password = String(form?.get("password")),
      redirectTo = location.origin;
    set(t("Please wait…", "कृपया प्रतीक्षा करें…"));
    try {
      const res = await (action === "google"
        ? auth.signInWithOAuth({ provider: "google", options: { redirectTo } })
        : action === "logout"
          ? auth.signOut()
          : action === "change"
            ? auth.updateUser({ password })
            : action === "reset"
              ? auth.resetPasswordForEmail(email, { redirectTo })
              : action === "register"
                ? auth.signUp({ email, password })
                : auth.signInWithPassword({ email, password }));
      if (res.error) throw res.error;
      set(
        ["reset", "register"].includes(action)
          ? t("Check your email.", "अपना ईमेल देखें।")
          : t("Done", "पूरा हुआ"),
      );
      change("login");
    } catch {
      set(
        t(
          "Account request failed. Check your details or try later.",
          "खाते का अनुरोध विफल हुआ। विवरण जाँचें या बाद में प्रयास करें।",
        ),
      );
    }
  }
  return (
    <section>
      <h2>{t("Optional account", "वैकल्पिक खाता")}</h2>
      {logged && mode !== "change" ? (
        <button onClick={() => submit("logout")}>
          {t("Sign out", "साइन आउट")}
        </button>
      ) : (
        <>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit(mode, new FormData(e.currentTarget));
            }}
          >
            <label>
              {t("Action", "कार्य")}
              <select value={mode} onChange={(e) => change(e.target.value)}>
                <option value="login">{t("Sign in", "साइन इन")}</option>
                <option value="register">{t("Register", "पंजीकरण")}</option>
                <option value="reset">
                  {t("Reset password", "पासवर्ड रीसेट")}
                </option>
                <option value="change">
                  {t("Set new password", "नया पासवर्ड बनाएँ")}
                </option>
              </select>
            </label>
            {mode !== "change" && (
              <label>
                {t("Email", "ईमेल")}
                <input name="email" type="email" required />
              </label>
            )}
            {mode !== "reset" && (
              <label>
                {t("Password", "पासवर्ड")}
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  required
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />
              </label>
            )}
            <button className="primary">{t("Continue", "जारी रखें")}</button>
          </form>
          <button onClick={() => submit("google")}>
            {t("Continue with Google", "Google से जारी रखें")}
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
