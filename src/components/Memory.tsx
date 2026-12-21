import { Bookmark, ScanText } from "lucide-react";
import { PrivateNote } from "./PrivateNote";
import { useRef, useEffect } from "react";
import { useState } from "react";
import { download } from "../services/download";
export type Note = {
  title: string;
  text: string;
  pinned?: boolean;
  group?: string;
  sealed?: boolean;
};
export function Memory({
  scan,
  notes,
  set,
  h,
  play,
}: {
  scan: () => void;
  notes: Note[];
  set: (v: Note[]) => void;
  h: boolean;
  play: (s: string) => void;
}) {
  const current = useRef<Note[] | null>(notes);
  useEffect(() => {
    current.current = notes;
    return () => {
      current.current = null;
    };
  }, [notes]);
  const [query, search] = useState("");
  const [only, filter] = useState(false);
  const t = (a: string, b: string) => (h ? b : a);
  return (
    <section className="panel">
      <p>
        {t(
          "Only text you choose to save appears here. Anyone with this browser can read unlocked notes. Lock individual notes below.",
          "केवल चुना हुआ पाठ यहाँ दिखता है। ब्राउज़र का उपयोग करने वाले इसे देख सकते हैं।",
        )}
      </p>
      {!notes.length ? (
        <div className="emptyNotes">
          <Bookmark />
          <h2>{t("No saved text yet", "अभी कोई पाठ नहीं सहेजा गया")}</h2>
          <p>
            {t(
              "Choose Save text after reading a label or document.",
              "लेबल या दस्तावेज़ पढ़ने के बाद पाठ सहेजें चुनें।",
            )}
          </p>
          <button className="primary" onClick={scan}>
            <ScanText />
            {t("Read text", "पाठ पढ़ें")}
          </button>
        </div>
      ) : (
        <button
          onClick={() => {
            if (confirm(t("Clear saved text?", "सहेजा पाठ हटाएँ?"))) set([]);
          }}
        >
          {t("Clear history", "इतिहास हटाएँ")}
        </button>
      )}
      {!!notes.length && (
        <>
          <label>
            {t(
              "Search saved text, titles and tags",
              "सहेजा पाठ, शीर्षक या टैग खोजें",
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="row">
            <button aria-pressed={only} onClick={() => filter(!only)}>
              {t("Bookmarks only", "केवल बुकमार्क")}
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Download all saved text as an unencrypted file?",
                      "सारा पाठ बिना एन्क्रिप्शन डाउनलोड करें?",
                    ),
                  )
                )
                  download(
                    "sanjaya-notes.json",
                    JSON.stringify(notes, null, 2),
                  );
              }}
            >
              {t("Export notes", "नोट डाउनलोड")}
            </button>
          </div>
        </>
      )}
      {notes.map(
        (n, i) =>
          (!only || n.pinned) &&
          [n.text, n.title, n.group]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()) && (
            <article key={n.sealed ? n.text.slice(0, 32) : i}>
              {!n.sealed && (
                <>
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
                  <label>
                    {t("Tag", "टैग")}
                    <input
                      value={n.group || ""}
                      maxLength={36}
                      onChange={(e) =>
                        set(
                          notes.map((a, k) =>
                            i === k ? { ...a, group: e.target.value } : a,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    aria-pressed={!!n.pinned}
                    onClick={() =>
                      set(
                        notes.map((a, k) =>
                          i === k ? { ...a, pinned: !a.pinned } : a,
                        ),
                      )
                    }
                  >
                    {n.pinned
                      ? t("Remove bookmark", "बुकमार्क हटाएँ")
                      : t("Bookmark", "बुकमार्क")}
                  </button>
                  <p className="result">{n.text}</p>
                </>
              )}
              <PrivateNote
                note={n}
                h={h}
                play={play}
                lock={(v) => {
                  const list = current.current;
                  if (list?.includes(n))
                    set(list.map((a) => (a === n ? v : a)));
                }}
              />
              <div className="row">
                {!n.sealed && (
                  <button data-voice="playNote" onClick={() => play(n.text)}>
                    {t("Listen", "सुनें")}
                  </button>
                )}
                <button onClick={() => set(notes.filter((_, k) => i !== k))}>
                  {t("Delete", "हटाएँ")}
                </button>
              </div>
            </article>
          ),
      )}
    </section>
  );
}
