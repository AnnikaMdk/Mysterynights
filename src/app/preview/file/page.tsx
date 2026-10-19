"use client";

import FileBook from "@/components/FileBook";
import type { Folder, FolderPage } from "@/lib/types";

/**
 * A person's file, as it is handed over.
 *
 * The real one reads from the database, so a file cannot be looked at until
 * a case has been seeded and released. This is Adrian Blake's, word for word
 * from docs/case-02/files/14-blake.md, so the pages can be read and argued
 * with before any of that is true.
 *
 * It is the three-page shape every person in Case 02 now has: what the
 * Agency says about them, who they are on paper, and the cover sheet of the
 * latest medical — findings withheld, because the findings are a lock.
 *
 * Delete alongside the other previews once there is a real case to open.
 */

const BLAKE: Folder = {
  id: "preview-blake",
  storyline_id: null,
  title: "Blake, Adrian",
  subject: "Head of Home Security",
  kind: "person",
  cover_label: "PERSONNEL · HS-01",
  is_suspect: true,
  interview_room_url: null,
  interview_figure_url: "/interview/blake-figure.png",
  interview_intro: null,
  interview_group: null,
  interview_summary: null,
  sort_order: 0,
  created_at: "",
};

const PAGES: FolderPage[] = [
  {
    id: "pg1",
    folder_id: BLAKE.id,
    page_order: 1,
    heading: "Service record",
    content:
      "BLAKE, Adrian. Head of Home Security.\n\n" +
      "Personnel code 205.\n\n" +
      "Joined the Agency in 2003.\n\n" +
      "Six postings, all domestic. Every one of them approved at Directorate " +
      "level.\n\n" +
      "Responsible for building access, badges and doors.\n\n" +
      "Approving officer on file: withheld.",
    image_url: null,
    created_at: "",
  },
  {
    id: "pg2",
    folder_id: BLAKE.id,
    page_order: 2,
    heading: "Personnel summary",
    content:
      "BLAKE, Adrian · Head of Home Security · Code 205\n\n" +
      "With the Agency since 2003. Six postings, all domestic.\n\n" +
      "Clearance: Directorate. Status: active.\n\n" +
      "Doors, badges and building access. Nothing operational, nothing " +
      "overseas, and nothing that would put him in a room with any of the " +
      "other four.\n\n" +
      "Every posting approved at Directorate level. Approving officer on " +
      "file: withheld.",
    image_url: null,
    created_at: "",
  },
  {
    id: "pg3",
    folder_id: BLAKE.id,
    page_order: 3,
    heading: "Medical, latest",
    content:
      "Last examination: October 2, 2026.\n\n" +
      "Examining physician: not one of ours. He is seen privately, and has " +
      "been for as long as the file runs.\n\n" +
      "Fitness: cleared. No restrictions.\n\n" +
      "FINDINGS WITHHELD. The record itself is on the medical terminal and " +
      "opens to verification.",
    image_url: null,
    created_at: "",
  },
];

export default function FilePreviewPage() {
  return (
    <main className="min-h-screen bg-[var(--th-night)] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
          FILE PREVIEW · NOT A REAL CASE
        </p>
        <h1 className="typewriter mt-1 text-xl tracking-[0.1em] text-[var(--th-text-bright)]">
          TURN THE PAGES
        </h1>
        <p className="mt-2 text-xs text-[var(--th-text-dim)]">
          Three pages: the service record, the personnel summary, and the cover
          sheet of the latest medical. Click the left or right third of the
          page, or use the arrow keys.
        </p>

        <div className="mt-8">
          <FileBook folder={BLAKE} pages={PAGES} />
        </div>
      </div>
    </main>
  );
}
