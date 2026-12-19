export type Note = { title: string; text: string };
export function Memory({
  notes,
  set,
  h,
  play,
}: {
  notes: Note[];
  set: (v: Note[]) => void;
  h: boolean;
  play: (s: string) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  return (
    <section className="panel">
      <p>
        {t(
          "Only text you choose to save appears here. Anyone using this browser may see it.",
          "केवल चुना हुआ पाठ यहाँ दिखता है। ब्राउज़र का उपयोग करने वाले इसे देख सकते हैं।",
        )}
      </p>
      {!notes.length ? (
        <p>{t("Use Save text after a scan.", "जाँच के बाद पाठ सहेजें।")}</p>
      ) : (
        <button
          onClick={() => {
            if (confirm(t("Clear saved text?", "सहेजा पाठ हटाएँ?"))) set([]);
          }}
        >
          {t("Clear history", "इतिहास हटाएँ")}
        </button>
      )}
      {notes.map((n, i) => (
        <article key={i}>
          <label>
            {t("Title", "शीर्षक")}
            <input
              maxLength={60}
              value={n.title}
              onChange={(e) =>
                set(
                  notes.map((a, k) =>
                    k === i ? { ...a, title: e.target.value } : a,
                  ),
                )
              }
            />
          </label>
          <p className="result">{n.text}</p>
          <div className="row">
            <button onClick={() => play(n.text)}>{t("Listen", "सुनें")}</button>
            <button onClick={() => set(notes.filter((_, k) => i !== k))}>
              {t("Delete", "हटाएँ")}
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
