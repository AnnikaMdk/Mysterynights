"use client";

import { useCallback, useEffect, useState } from "react";
import IndianLanding from "@/components/IndianLanding";
import LeafCanvas from "@/components/leaves/LeafCanvas";
import TrainPass from "@/components/train/TrainPass";
import MonsoonRain from "@/components/train/MonsoonRain";
import { useScreenLoading } from "@/lib/screenReady";
import DeskFolder from "@/components/DeskFolder";
import DeskLock from "@/components/DeskLock";
import DeskFloorPlan from "@/components/DeskFloorPlan";
import FileBook from "@/components/FileBook";
import NoirBeatCard from "@/components/beats/NoirBeatCard";
import ImageLightbox from "@/components/ImageLightbox";
import FeaturesEditor from "@/components/admin/FeaturesEditor";
import StationDesk from "@/components/desk/StationDesk";
import TempleDesk from "@/components/desk/TempleDesk";
import type { DeskProps } from "@/components/desk/types";
import { useSettings } from "@/lib/settings";
import { applyTheme, arrivalOf, THEME_LABELS, type Theme } from "@/lib/theme";
import type { DevicePublic, DeskItem, FloorPlan, Folder, FolderPage, LockPublic, StorylineBeat } from "@/lib/types";

/**
 * Every surface of the game in one theme, with no sign-in and no database.
 *
 * Made for the Indian themes, which have no case yet to be seen in. The
 * leaves can be replayed, or frozen at a moment to look at one frame. The
 * theme switch here is a preview: it writes no cookie and is gone on reload.
 */

const PICK: Theme[] = ["pichwai", "bazaar", "noir", "cyber_cia"];

const FOLDER: Folder = {
  id: "p-folder",
  storyline_id: null,
  title: "THE PRIEST",
  subject: "Keeper of the inner shrine",
  kind: "person",
  cover_label: "PERSON OF INTEREST",
  is_suspect: true,
  interview_room_url: null,
  interview_figure_url: null,
  interview_intro: null,
  interview_group: null,
  interview_summary: null,
  sort_order: 0,
  created_at: "",
};

const PAGES: FolderPage[] = [
  { id: "p1", folder_id: "p-folder", page_order: 0, heading: "STATEMENT", content: "He says the lamp was lit at dusk and the doors were barred from inside.\n\nNobody else had the key to the inner shrine.", image_url: null, created_at: "" },
  { id: "p2", folder_id: "p-folder", page_order: 1, heading: "NOTES", content: "The oil in the lamp had burned for less than an hour.", image_url: null, created_at: "" },
];

const LOCK: LockPublic = {
  id: "p-lock",
  storyline_id: null,
  title: "THE TEMPLE CHEST",
  prompt: "Four numbers.",
  image_url: null,
  kind: "keypad",
  code_length: 4,
  max_attempts: 10,
  sort_order: 0,
};

const PLAN = {
  id: "p-plan",
  storyline_id: null,
  title: "THE COURTYARD",
  image_url: null,
  sort_order: 0,
  created_at: "",
} as unknown as FloorPlan;

const BEAT: StorylineBeat = {
  id: "p-beat",
  storyline_id: null as unknown as string,
  sort_order: 0,
  title: "THE LAMP WENT OUT",
  narration: "At the second bell the shrine was dark.\n\nBy morning the chest was empty.",
  trigger_kind: "start",
  trigger_minutes: null,
  trigger_lock_id: null,
  opens_accusation: false,
  supersedes_beat_id: null,
  created_at: "",
};

const DEVICE: DevicePublic = {
  id: "p-device",
  storyline_id: null,
  kind: "phone",
  label: "THE GUARD'S PHONE",
  owner_name: "R. Iyer",
  lock_hint: null,
  is_locked: true,
  max_attempts: 5,
  sort_order: 0,
  created_at: "",
};

/** A desk with one of everything on it, for the themes with their own desk. */
const DESK_ITEMS: DeskItem[] = [
  { kind: "folder", sortOrder: 0, data: FOLDER },
  { kind: "folder", sortOrder: 1, data: { ...FOLDER, id: "p-folder-2", kind: "topic", is_suspect: false, cover_label: null, title: "THE LAST LOCAL" } },
  { kind: "floorplan", sortOrder: 2, data: PLAN },
  { kind: "lock", sortOrder: 3, data: LOCK },
  { kind: "lock", sortOrder: 4, data: { ...LOCK, id: "p-lock-2", title: "THE BRASS BOX" } },
  { kind: "device", sortOrder: 5, data: DEVICE },
];

const DESK: DeskProps = {
  player: null,
  session: null,
  items: DESK_ITEMS,
  solvedLocks: new Set(["p-lock-2"]),
  openedDevices: new Set(),
  justArrived: new Set(),
  briefingUnread: 0,
  stage: "closed",
  filed: false,
  waitingOn: [],
  live: true,
  busy: false,
  error: null,
  isAdmin: false,
  grain: false,
  place: null,
  hasMap: false,
  showInterviews: false,
  showRequests: false,
  showEvidence: false,
  showStandings: false,
};

/** A pretend screen that takes `ms` to load, for watching the wait on board. */
function SlowScreen({ ms, onLoaded }: { ms: number; onLoaded: () => void }) {
  const [loading, setLoading] = useState(true);
  useScreenLoading(loading);
  useEffect(() => {
    const id = window.setTimeout(() => {
      setLoading(false);
      onLoaded();
    }, ms);
    return () => window.clearTimeout(id);
  }, [ms, onLoaded]);
  return null;
}

export default function ThemePreview() {
  const { settings } = useSettings();
  const [theme, setTheme] = useState<Theme>("pichwai");
  const [pass, setPass] = useState(0);
  const [frozen, setFrozen] = useState<number | null>(null);
  const [beat, setBeat] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [slow, setSlow] = useState(0);
  const loaded = useCallback(() => setSlow(0), []);

  // A frame later, because ThemeProvider applies the real theme after this
  // page mounts and would otherwise paint over the preview.
  useEffect(() => {
    const id = requestAnimationFrame(() => applyTheme(theme, { persist: false }));
    return () => cancelAnimationFrame(id);
  }, [theme]);

  const label = "typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]";
  const field =
    "mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 font-mono text-base text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none";

  return (
    <main className="relative min-h-screen bg-[var(--th-night)] text-[var(--th-text)]">
      {/* The pass, or one frame of it. Modern India runs its train and its
          rain instead; the train has no frozen frame. */}
      {arrivalOf(theme) === "train" && settings.fog && <MonsoonRain />}
      {arrivalOf(theme) === "train" ? (
        pass > 0 && <TrainPass pathname={`preview-${pass}`} dir={pass % 2 ? 1 : -1} />
      ) : frozen !== null ? (
        <LeafCanvas key={`f-${theme}-${frozen}`} theme={theme} mode="pass" at={frozen} className="z-[70]" />
      ) : (
        pass > 0 && <LeafCanvas key={`p-${theme}-${pass}`} theme={theme} mode="pass" className="z-[70]" />
      )}

      <div className="fixed right-3 bottom-3 z-[90] flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-2 border border-[var(--th-line)] bg-[var(--th-night-soft)] p-2">
        {PICK.map((t) => (
          <button key={t} type="button" onClick={() => setTheme(t)} className={`btn btn-sm ${theme === t ? "btn-primary" : "btn-ghost"}`}>
            {THEME_LABELS[t]}
          </button>
        ))}
        <button type="button" onClick={() => { setFrozen(null); setPass((n) => n + 1); }} className="btn btn-sm btn-go">
          {arrivalOf(theme) === "train" ? "RUN THE TRAIN" : "PLAY THE LEAVES"}
        </button>
        {arrivalOf(theme) === "train" && (
          <button type="button" onClick={() => { setSlow(4000); setPass((n) => n + 1); }} className="btn btn-sm btn-ghost">
            TO A SLOW SCREEN
          </button>
        )}
        {slow > 0 && <SlowScreen ms={slow} onLoaded={loaded} />}
        <label className="flex items-center gap-2 font-mono text-[12px] text-[var(--th-text-dim)]">
          FRAME
          <input
            type="range"
            min={0}
            max={1700}
            step={50}
            value={frozen ?? 0}
            onChange={(e) => setFrozen(Number(e.target.value))}
          />
          {frozen ?? "—"}
        </label>
      </div>

      {/* Landing */}
      <IndianLanding
        theme={theme}
        onEnter={() => setPass((n) => n + 1)}
        onQuit={() => {}}
        user={null}
        player={null}
        session={null}
        loading={false}
        settings={settings}
      />

      {/* The whole desk, for a theme that has one of its own. In the game it
          is its own page, /table; here it follows the landing (/) so both
          can be seen at once. */}
      {(theme === "bazaar" || theme === "pichwai") && (
        <>
          <p className="typewriter border-y border-[var(--th-line)] bg-[var(--th-night-soft)] px-4 py-3 text-center text-[12px] tracking-[0.14em] text-[var(--th-text-dim)]">
            ABOVE: THE LANDING PAGE (/) · BELOW: THE DESK (/table)
          </p>
          {theme === "bazaar" ? <StationDesk {...DESK} /> : <TempleDesk {...DESK} />}
        </>
      )}

      <div className="desk relative">
        <div className="relative z-10 mx-auto max-w-5xl space-y-16 px-4 py-16 sm:px-6">
          <section>
            <p className={label}>BUTTONS</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary">PRIMARY</button>
              <button type="button" className="btn btn-go">RELEASE</button>
              <button type="button" className="btn btn-danger">REMOVE</button>
              <button type="button" className="btn btn-ghost">SECONDARY</button>
              <button type="button" className="btn btn-ghost btn-sm">SMALL</button>
              <button type="button" className="btn btn-primary" disabled>DISABLED</button>
            </div>
          </section>

          <section>
            <p className={label}>ON THE DESK</p>
            <div className="mt-8 flex flex-wrap items-start gap-x-10 gap-y-14">
              <DeskFolder folder={FOLDER} index={0} />
              <DeskFloorPlan plan={PLAN} index={1} />
              <DeskLock lock={LOCK} index={2} />
              <DeskLock lock={{ ...LOCK, id: "p-lock-2", title: "THE BRASS BOX" }} index={3} solved />
            </div>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="paper grain p-6">
              <div className="relative z-10">
                <p className={label}>A CARD</p>
                <h2 className="typewriter mt-1 text-xl text-[var(--th-ink)]">THE PRIEST&apos;S ACCOUNT</h2>
                <p className="dossier-body mt-3">{"He says the lamp was lit at dusk and the doors\nwere barred from inside."}</p>
                <span className="stamp mt-4 inline-block text-[12px]">WITNESS</span>
              </div>
            </div>

            <form className="paper grain p-6" onSubmit={(e) => e.preventDefault()}>
              <div className="relative z-10 space-y-5">
                <p className={label}>A FORM</p>
                <label className="block">
                  <span className={label}>EMAIL</span>
                  <input type="email" placeholder="you@example.com" className={field} />
                </label>
                <label className="block">
                  <span className={label}>CASE</span>
                  <select className={field}>
                    <option>The lamp at the shrine</option>
                    <option>Falling Star</option>
                  </select>
                </label>
                <label className="block">
                  <span className={label}>NOTES</span>
                  <textarea rows={2} className={field} defaultValue="दीपक बुझ गया · ದೀಪ ಆರಿತು" />
                </label>
                <label className="flex items-center gap-3 typewriter text-[15px] text-[var(--th-ink)]">
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-[var(--th-mark)]" />
                  The map
                </label>
                <p className="font-mono text-[13px] text-[var(--th-err)]">That is not the answer. Two tries left.</p>
                <p className="font-mono text-[13px] text-[var(--th-ok)]">The chest is open.</p>
                <button type="submit" className="btn btn-primary">SAVE</button>
              </div>
            </form>
          </section>

          <section>
            <p className={label}>A DIALOG</p>
            <div className="paper grain mt-4 w-full max-w-sm p-6 sm:p-7">
              <div className="relative z-10">
                <p className={label}>LEAVING THE CASE</p>
                <h2 className="typewriter mt-1 text-lg leading-tight text-[var(--th-ink)]">STEP OFF THE SHRINE?</h2>
                <p className="dossier-body mt-3">{"The board stays exactly as you left it."}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-danger btn-sm">LEAVE</button>
                  <button type="button" className="btn btn-ghost btn-sm">STAY</button>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setBeat(true)} className="btn btn-ghost">OPEN A STORY SLIDE</button>
              <button type="button" onClick={() => setLightbox(true)} className="btn btn-ghost">OPEN A PICTURE</button>
            </div>
          </section>

          <section>
            <p className={label}>A FILE</p>
            <div className="mt-6">
              <FileBook folder={FOLDER} pages={PAGES} />
            </div>
          </section>

          <section>
            <p className={label}>WAITING</p>
            <p className="typewriter mt-6 animate-pulse text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
              SEARCHING THE DRAWER…
            </p>
          </section>
        </div>
      </div>

      {/* The Control Room, with its own walls. */}
      <section className="relative bg-[var(--th-room)] px-4 py-12 sm:px-6">
        <div aria-hidden className="control-room-wash pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,var(--th-room-wash-a)_0%,var(--th-room-wash-b)_60%,var(--th-room-wash-c)_100%)]" />
        <div className="relative z-10 mx-auto max-w-5xl">
          <header className="border-b border-[var(--th-brass)]/30 pb-4">
            <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-mute-warm)]">THE CONTROL ROOM</p>
            <h2 className="typewriter mt-1 text-2xl text-[var(--th-text-bright)]">SWITCHES</h2>
          </header>
          <FeaturesEditor />
        </div>
      </section>

      {beat && (
        <NoirBeatCard beat={BEAT} position={1} total={1} onNext={() => setBeat(false)} onClose={() => setBeat(false)} busy={false} nothingYet={false} />
      )}
      {lightbox && (
        <ImageLightbox src="/case-02/map.webp" caption="A map of the old town." label="THE PRIEST" onClose={() => setLightbox(false)} />
      )}
    </main>
  );
}
