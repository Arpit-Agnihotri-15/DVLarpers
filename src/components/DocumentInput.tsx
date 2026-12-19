import { Files } from "lucide-react";
export function DocumentInput({
  h,
  busy,
  read,
}: {
  h: boolean;
  busy: boolean;
  read: (files: File[]) => void;
}) {
  return (
    <>
      <label className="picker">
        <Files />
        {h ? "PDF या कई पन्ने" : "PDF or multiple pages"}
        <input
          disabled={busy}
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            if (files.length) read(files);
          }}
        />
      </label>
      <small>
        {h
          ? "डिवाइस पर ही · 10 पन्ने, कुल 25 MB तक"
          : "On device only · Up to 10 pages and 25 MB combined"}
      </small>
    </>
  );
}
