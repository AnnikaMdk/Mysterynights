"use client";

/**
 * What a paper desk shows while a slide is unread: the slides come first.
 *
 * A slide releases the files for its part of the case, and both land at
 * once. Without this, a team opens the files on the way to the slide that
 * was meant to introduce them, and the story is told backwards. The CIA
 * desk has its own version of this (CyberDesk); this one is for the desks
 * on paper (1947, Modern India, Old India).
 */
export default function SlidesFirst({ count }: { count: number }) {
  return (
    <div className="mt-20 flex flex-col items-center text-center">
      <div className="paper animate-[riseIn_.6s_ease-out] w-full max-w-md rotate-[-1deg] p-7 shadow-[0_20px_50px_rgba(0,0,0,.8)] sm:p-8">
        <div className="relative z-10">
          <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
            NOTE, LEFT ON THE DESK
          </p>
          <p className="dossier-body mt-4">
            {count === 1
              ? "One slide is waiting for you.\n\nRead it first. Everything that comes with it will be laid on this desk as soon as you have read to the end."
              : `${count} slides are waiting for you.\n\nRead them first. Everything that comes with them will be laid on this desk as soon as you have read to the end.`}
          </p>
          <p className="typewriter mt-6 text-[12px] tracking-[0.12em] text-[var(--th-danger)]">
            — THE HOUSE
          </p>
        </div>
      </div>
    </div>
  );
}
