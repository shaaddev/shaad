import { useState } from "react";
import About from "./content/about.mdx";
import { mdxComponents } from "./components/mdx";
import { Notepad } from "./components/notepad";

function App() {
  const [showNotes, setShowNotes] = useState(false);

  return (
    <main className="flex min-h-[100dvh] w-full items-center justify-center bg-neutral-950 text-neutral-300">
      <div className="relative w-full max-w-2xl px-6 py-16">
        <article className="prose prose-invert prose-neutral max-w-none prose-headings:font-medium prose-h1:pr-12 prose-h1:text-2xl prose-h2:text-base prose-h2:text-neutral-500 prose-a:text-white prose-a:decoration-neutral-600 prose-a:underline-offset-4 prose-a:transition-colors prose-a:hover:decoration-white">
          <About components={mdxComponents} />
        </article>
        <button
          className="group absolute top-14 right-4 grid size-11 cursor-pointer place-items-center rounded-lg focus-visible:outline-blue-400"
          aria-label="Open notes"
          aria-haspopup="dialog"
          onClick={() => setShowNotes(true)}
        >
          <span
            aria-hidden="true"
            className="note-icon size-7 rotate-9 motion-safe:transition-transform group-hover:rotate-0 group-hover:scale-110 group-focus-visible:rotate-0"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-full mb-1 w-max rounded-md bg-neutral-800 px-2.5 py-1.5 text-xs text-neutral-200 opacity-0 motion-safe:transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            jot something down
          </span>
        </button>
      </div>
      {showNotes && <Notepad onClose={() => setShowNotes(false)} />}
    </main>
  );
}

export default App;
