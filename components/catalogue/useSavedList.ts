import { useRef, useState } from "react";

export default function useSavedList<T>(
  saved: T[],
  save: (list: T[]) => Promise<void>,
  onSaved: () => void | Promise<void>
) {
  const [unsaved, setUnsaved] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const latest = useRef<T[] | null>(null);
  const saving = useRef(false);

  const saveLatest = async () => {
    saving.current = true;
    while (latest.current) {
      while (latest.current) {
        const list = latest.current;
        latest.current = null;
        try {
          await save(list);
        } catch {
          latest.current = null;
          setError("Couldn't save the change. It has been undone.");
        }
      }
      await Promise.resolve(onSaved()).catch(() => {});
    }
    setUnsaved(null);
    saving.current = false;
  };

  const change = (list: T[]) => {
    setError("");
    setUnsaved(list);
    latest.current = list;
    if (!saving.current) {
      void saveLatest();
    }
  };

  return { list: unsaved ?? saved, change, error };
}
