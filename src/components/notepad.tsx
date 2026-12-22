import { useEffect, useRef, useState } from "react";
import autoAnimate, { type AutoAnimationPlugin } from "@formkit/auto-animate";
import {
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { useNotes } from "../lib/notes";
import { cn } from "../lib/utils";

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const timestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: "long",
  timeStyle: "short",
});
const iconButton =
  "grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30";

const animateRow: AutoAnimationPlugin = (row, action, before, after) => {
  // Fade out the old title before the next row slides into its place.
  if (action === "remove") {
    row.setAttribute("inert", "");
    return new KeyframeEffect(row, [{ opacity: 1 }, { opacity: 0 }], 95);
  }
  if (action === "add") {
    return new KeyframeEffect(row, [{ opacity: 0 }, { opacity: 1 }], {
      delay: 90,
      duration: 130,
      fill: "backwards",
    });
  }
  const offset = before && after ? before.top - after.top : 0;
  return new KeyframeEffect(
    row,
    [{ transform: `translateY(${offset}px)` }, { transform: "none" }],
    { duration: 230, easing: "cubic-bezier(0.45, 0, 0.2, 1)" },
  );
};

export function Notepad({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const [showList, setShowList] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarLabel = sidebarOpen ? "Hide sidebar" : "Show sidebar";
  const { notes, active, isDraft, error, edit, remove, select, create } =
    useNotes();

  useEffect(() => {
    dialog.current?.showModal();
    const sidebar = list.current;
    if (!sidebar) return;
    const motion = matchMedia(
      "(min-width: 48rem) and (prefers-reduced-motion: no-preference)",
    );
    let animation: ReturnType<typeof autoAnimate> | undefined;
    const syncMotion = () => {
      animation?.destroy?.();
      animation = motion.matches ? autoAnimate(sidebar, animateRow) : undefined;
    };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      motion.removeEventListener("change", syncMotion);
      animation?.destroy?.();
    };
  }, []);

  useEffect(() => {
    if (!showList) title.current?.focus();
  }, [active.id, showList]);

  function canClose() {
    return (
      !error ||
      (isDraft && notes.length === 1) ||
      window.confirm("Some changes couldn’t be saved. Close and discard them?")
    );
  }

  async function close() {
    const element = dialog.current;
    if (!element || element.inert || !canClose()) return;

    // Keep the native dialog open until the exit transition finishes.
    element.inert = true;
    await Promise.allSettled(element.getAnimations().map((a) => a.finished));
    element.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Notes"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="notepad m-auto h-dvh max-h-none w-full max-w-none bg-neutral-900 text-neutral-200 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm selection:bg-blue-400/30 **:focus-visible:outline-blue-400 md:h-[min(36rem,85dvh)] md:w-[min(54rem,94vw)] md:overflow-hidden md:rounded-2xl md:border md:border-neutral-700"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-1 border-b border-neutral-800 px-3 py-2">
          <button
            className={cn(iconButton, "text-blue-400 max-md:hidden")}
            aria-label={sidebarLabel}
            title={sidebarLabel}
            aria-controls="notes-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? (
              <PanelLeftClose size={19} />
            ) : (
              <PanelLeftOpen size={19} />
            )}
          </button>
          <button
            className={cn(
              "flex h-10 cursor-pointer items-center text-blue-400 md:hidden",
              showList && "hidden",
            )}
            onClick={() => setShowList(true)}
          >
            <ChevronLeft size={20} /> Notes
          </button>
          <h2
            className={cn(
              "flex items-center gap-2.5 pl-2 font-semibold text-neutral-100",
              !showList && "max-md:hidden",
            )}
          >
            <span aria-hidden="true" className="note-icon size-5" />
            Notes
          </h2>
          <div className="ml-auto flex items-center text-blue-400">
            <button
              title="Delete note"
              aria-label="Delete note"
              className={cn(iconButton, showList && "max-md:hidden")}
              disabled={isDraft}
              onClick={remove}
            >
              <Trash2 size={18} />
            </button>
            <button
              title="New note"
              aria-label="New note"
              className={iconButton}
              onClick={() => {
                if (isDraft) title.current?.focus();
                else create();
                setShowList(false);
              }}
            >
              <SquarePen size={19} />
            </button>
            <span className="mx-2 h-5 w-px bg-neutral-700" />
            <button
              title="Close notes"
              aria-label="Close notes"
              className={cn(iconButton, "text-neutral-400 hover:text-white")}
              onClick={close}
            >
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div
            className={cn(
              "notes-sidebar flex w-full flex-none justify-end overflow-hidden md:w-60",
              !showList && "max-md:hidden",
              !sidebarOpen && "md:invisible md:w-0",
            )}
          >
            <nav
              ref={list}
              id="notes-sidebar"
              aria-label="Your notes"
              className="w-full flex-none overflow-y-auto bg-neutral-950/40 p-2 md:w-60 md:border-r md:border-neutral-800"
            >
              {notes.map((note) => (
                <button
                  key={note.id}
                  aria-current={note.id === active.id}
                  className="mb-1 block w-full cursor-pointer rounded-lg px-3 py-3 text-left hover:bg-white/5 aria-current:bg-blue-500/25 motion-safe:transition-colors"
                  onClick={() => {
                    select(note);
                    setShowList(false);
                  }}
                >
                  <span className="block truncate text-sm font-semibold text-neutral-100">
                    {note.title.trim() ||
                      (note.content ? "Untitled" : "New Note")}
                  </span>
                  <span className="mt-1 flex gap-2 text-xs text-neutral-400">
                    <span className="shrink-0 text-neutral-300">
                      {shortDate.format(note.updatedAt)}
                    </span>
                    <span className="truncate">
                      {note.content.trim() || "No additional text"}
                    </span>
                  </span>
                </button>
              ))}
            </nav>
          </div>
          <div
            key={active.id}
            className={cn(
              "note-editor flex min-w-0 flex-1 flex-col px-6 pt-5 pb-4 md:px-9",
              showList && "max-md:hidden",
            )}
          >
            <p className="mb-6 text-center text-xs text-neutral-400">
              {timestamp.format(active.updatedAt)}
            </p>
            <input
              ref={title}
              aria-label="Note title"
              placeholder="Title"
              value={active.title}
              className="mb-2 text-3xl font-semibold tracking-tight text-neutral-100 caret-blue-400 outline-none placeholder:text-neutral-500"
              onChange={(event) => edit({ title: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  body.current?.focus();
                }
              }}
            />
            <textarea
              ref={body}
              aria-label="Note body"
              placeholder="Start writing…"
              value={active.content}
              className="min-h-0 flex-1 resize-none leading-7 caret-blue-400 outline-none placeholder:text-neutral-500"
              onChange={(event) => edit({ content: event.target.value })}
            />
            <p
              role="status"
              className={cn(
                "pt-3 text-center text-xs text-neutral-400",
                error && "text-blue-400",
              )}
            >
              {error
                ? `${error}. Copy your notes before closing.`
                : isDraft
                  ? "Notes save in this browser only"
                  : "Saved in this browser"}
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
