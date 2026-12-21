import { useState } from "react";

type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
};

// Keep notepad-mini's guest format. Empty drafts live only in the editor.
const storageKey = "guest_notes_v1";

function isNote(value: unknown): value is Note {
  if (!value || typeof value !== "object") return false;
  const note = value as Partial<Note>;
  return (
    typeof note.id === "string" &&
    typeof note.title === "string" &&
    typeof note.content === "string" &&
    typeof note.createdAt === "number" &&
    typeof note.updatedAt === "number" &&
    Number.isFinite(new Date(note.updatedAt).getTime())
  );
}

function loadNotes(): { notes: Note[]; raw: string | null | undefined } {
  try {
    const raw = localStorage.getItem(storageKey);
    const notes: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(notes) && notes.every(isNote)) {
      return { notes: notes.sort((a, b) => b.updatedAt - a.updatedAt), raw };
    }
  } catch {
    // A visitor can still write and copy text if storage is unavailable.
  }
  return { notes: [], raw: undefined };
}

type Edit = Partial<Pick<Note, "title" | "content">>;

function applyEdit(note: Note, change: Edit): Note {
  return { ...note, ...change, updatedAt: Date.now() };
}

function draft(): Note {
  const now = Date.now();
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: "",
    content: "",
    createdAt: now,
    updatedAt: now,
  };
}

export function useNotes() {
  const [{ notes, raw }, setStore] = useState(loadNotes);
  const [active, setActive] = useState(() => notes[0] ?? draft());
  const [error, setError] = useState(
    raw === undefined ? "Browser storage unavailable" : "",
  );

  function save(next: Note[]) {
    let saved = raw;
    try {
      if (raw === undefined) {
        setError("Browser storage unavailable");
      } else if (localStorage.getItem(storageKey) !== raw) {
        setError("Notes changed in another tab");
      } else {
        const data = JSON.stringify(next);
        localStorage.setItem(storageKey, data);
        saved = data;
        setError("");
      }
    } catch {
      setError("Couldn’t save to this browser");
    }
    setStore({ notes: next, raw: saved });
  }

  const others = notes.filter((note) => note.id !== active.id);
  const isDraft = !active.title && !active.content;

  function edit(change: Edit) {
    const updated = applyEdit(active, change);
    setActive(updated);
    save(updated.title || updated.content ? [updated, ...others] : others);
  }

  function remove() {
    if (!window.confirm("Delete this note?")) return;
    save(others);
    setActive(others[0] ?? draft());
  }

  return {
    notes: isDraft ? [active, ...others] : notes,
    active,
    isDraft,
    error,
    edit,
    remove,
    select: setActive,
    create: () => setActive(draft()),
  };
}
