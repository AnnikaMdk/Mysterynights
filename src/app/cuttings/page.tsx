import BackLink from "@/components/BackLink";

/**
 * The six cuttings Hale spreads on the table, on their own screen.
 *
 * They are not a folder and not evidence: they are six whole newspaper
 * pages, six different designs thirty years apart, and the puzzle is read
 * off the design as much as the words — a masthead, a day of the week that
 * does not match its date, a column of real furniture around one invented
 * story. Flattening them into dossier pages would throw away the thing a
 * team is supposed to look at.
 *
 * So the sheets stay as the document they were drawn as,
 * public/case-02/cuttings.html, and this page frames it with a way back.
 * The iframe is deliberate: that file is self-contained down to the
 * photographs, it carries its own print stylesheet, and nothing in it needs
 * to know it is inside the app.
 *
 * Nothing here is secret. A team only reaches this page once the case has
 * released the cuttings — the link appears on the desk with the lock — and
 * there is no answer in the file, only the six pages. See the link in
 * src/components/desk/CyberDesk.tsx.
 */
export const metadata = {
  title: "The cuttings",
};

export default function CuttingsPage() {
  return (
    <main className="flex h-screen flex-col bg-[var(--th-night)] text-[var(--th-text)]">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--th-line)] px-4 py-3 sm:px-6">
        <BackLink
            source={{ table: "locks_public", column: "title", value: "The cuttings" }}
            className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
            deskLabel="‹ BACK TO THE DESK"
          />

        <div className="mr-auto">
          <p className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-accent)]">
            FROM HALE · NOT AGENCY MATERIAL
          </p>
          <h1 className="font-mono text-sm font-extrabold tracking-[0.1em] text-[var(--th-text-bright)]">
            THE CUTTINGS
          </h1>
        </div>

        <p className="max-w-sm text-xs leading-relaxed text-[var(--th-text-dim)]">
          Six of them. He has been collecting them since the spring. You may
          look anything here up by any means you have.
        </p>
      </header>

      {/* The sheets themselves, scrolling inside their own document. */}
      <iframe
        src="/case-02/cuttings.html"
        title="Six newspaper cuttings"
        className="min-h-0 w-full flex-1 border-0 bg-[#14130f]"
      />
    </main>
  );
}
