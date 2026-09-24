"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Storyline } from "@/lib/types";

/**
 * Write the devices: a handset with its chats and call log, and a laptop with
 * its mail and its files.
 *
 * Master and detail, like the interview editor, because a device is not one
 * row — it is a row with four kinds of thing hanging off it. Pick the device
 * on the left, write what is on it on the right.
 *
 * The password is an ordinary field here for the same reason the lock's
 * solution is: only the admin can read this table at all, and a player never
 * selects from it. They call unlock_device(), which compares server-side and
 * answers yes or no. Nothing on this screen is ever sent to a player.
 *
 * Rows are saved one at a time and on purpose. A device can hold sixty
 * messages, and a single Save covering all of them is a single failure
 * covering all of them.
 */

/* The table rows, as the admin reads them. Deliberately not the DevicePayload
   in lib/types: that is the shape open_device() hands a PLAYER, and it never
   carries a password. Sharing one type between the two would be the kind of
   convenience that eventually puts the answer in a browser. */
type DeviceKind = "phone" | "laptop";

type DeviceRow = {
  id: string;
  storyline_id: string | null;
  kind: DeviceKind;
  label: string;
  owner_name: string | null;
  lock_hint: string | null;
  password: string | null;
  case_sensitive: boolean;
  max_attempts: number;
  success_text: string | null;
  failure_text: string;
  sort_order: number;
};

type ThreadRow = {
  id: string;
  device_id: string;
  contact_name: string;
  contact_meta: string | null;
  sort_order: number;
};

type MessageRow = {
  id: string;
  thread_id: string;
  is_them: boolean;
  body: string;
  sent_label: string | null;
  sort_order: number;
};

type CallRow = {
  id: string;
  device_id: string;
  contact_name: string;
  contact_meta: string | null;
  direction: "in" | "out" | "missed";
  duration_label: string | null;
  called_label: string | null;
  sort_order: number;
};

type EmailRow = {
  id: string;
  device_id: string;
  from_name: string;
  from_addr: string | null;
  to_addr: string | null;
  subject: string;
  body: string | null;
  sent_label: string | null;
  unread: boolean;
  sort_order: number;
};

type FileRow = {
  id: string;
  device_id: string;
  folder: string;
  name: string;
  kind: "doc" | "image" | "sheet";
  body: string | null;
  image_url: string | null;
  size_label: string | null;
  sort_order: number;
};

const LABEL = "typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]";
const FIELD =
  "typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[14px] text-[var(--th-ink)] focus:border-[var(--th-danger)] focus:outline-none";
const AREA =
  "dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none";
const SELECT =
  "typewriter mt-1 w-full border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 px-2 py-1.5 text-[12px] text-[var(--th-ink)] focus:outline-none";

export default function DeviceEditor() {
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [messages, setMessages] = useState<Record<string, MessageRow[]>>({});
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const selected = devices.find((d) => d.id === selectedId) ?? null;

  const load = useCallback(async () => {
    const [devRes, storyRes] = await Promise.all([
      supabase.from("devices").select("*").order("sort_order"),
      supabase.from("storylines").select("*").order("sort_order"),
    ]);

    if (devRes.error) {
      setError(devRes.error.message);
      setLoading(false);
      return;
    }

    setDevices((devRes.data ?? []) as DeviceRow[]);
    setStorylines((storyRes.data ?? []) as Storyline[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // The loader awaits before it touches state; the rule cannot see across
    // an await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  /** Everything on one device. Loaded on selection, not up front. */
  const loadContents = useCallback(async (deviceId: string) => {
    const [thRes, callRes, mailRes, fileRes] = await Promise.all([
      supabase.from("device_threads").select("*").eq("device_id", deviceId).order("sort_order"),
      supabase.from("device_calls").select("*").eq("device_id", deviceId).order("sort_order"),
      supabase.from("device_emails").select("*").eq("device_id", deviceId).order("sort_order"),
      supabase.from("device_files").select("*").eq("device_id", deviceId).order("folder").order("sort_order"),
    ]);

    const th = (thRes.data ?? []) as ThreadRow[];
    setThreads(th);
    setCalls((callRes.data ?? []) as CallRow[]);
    setEmails((mailRes.data ?? []) as EmailRow[]);
    setFiles((fileRes.data ?? []) as FileRow[]);

    if (th.length) {
      const msgRes = await supabase
        .from("device_messages")
        .select("*")
        .in("thread_id", th.map((t) => t.id))
        .order("sort_order");
      const grouped: Record<string, MessageRow[]> = {};
      for (const m of (msgRes.data ?? []) as MessageRow[]) {
        (grouped[m.thread_id] ??= []).push(m);
      }
      setMessages(grouped);
    } else {
      setMessages({});
    }
  }, []);

  async function select(id: string) {
    setSelectedId(id);
    setShowPassword(false);
    setError(null);
    setNote(null);
    await loadContents(id);
  }

  function flash(message: string) {
    setNote(message);
    window.setTimeout(() => setNote(null), 2200);
  }

  /* ---- The device itself ---------------------------------------------- */

  async function addDevice(kind: DeviceKind) {
    const nextOrder = devices.length
      ? Math.max(...devices.map((d) => d.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("devices")
      .insert({
        kind,
        label: kind === "phone" ? "New handset" : "New laptop",
        // A laptop is locked by default and a phone is not. That is the
        // difference between the two objects, so it is the default.
        password: kind === "laptop" ? "000000" : null,
        sort_order: nextOrder,
        storyline_id: selected?.storyline_id ?? storylines[0]?.id ?? null,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the device.");
      return;
    }

    const row = data as DeviceRow;
    setDevices((prev) => [...prev, row]);
    await select(row.id);
  }

  function editDevice(patch: Partial<DeviceRow>) {
    if (!selectedId) return;
    setDevices((prev) =>
      prev.map((d) => (d.id === selectedId ? { ...d, ...patch } : d)),
    );
  }

  async function saveDevice() {
    if (!selected) return;
    setBusy(true);
    setError(null);

    const { error } = await supabase
      .from("devices")
      .update({
        kind: selected.kind,
        label: selected.label,
        owner_name: selected.owner_name,
        lock_hint: selected.lock_hint,
        // Blank means "not locked at all", which is a real state and not the
        // same as an empty password.
        password: selected.password?.trim() ? selected.password.trim() : null,
        case_sensitive: selected.case_sensitive,
        max_attempts: selected.max_attempts,
        success_text: selected.success_text,
        failure_text: selected.failure_text,
        storyline_id: selected.storyline_id,
      })
      .eq("id", selected.id);

    setBusy(false);
    if (error) setError(error.message);
    else flash("Device saved.");
  }

  async function removeDevice(d: DeviceRow) {
    if (
      !window.confirm(
        `Delete "${d.label}"? Everything on it goes too — chats, calls, mail, files, and every player's progress against it.`,
      )
    ) {
      return;
    }
    const { error } = await supabase.from("devices").delete().eq("id", d.id);
    if (error) {
      setError(error.message);
      return;
    }
    setDevices((prev) => prev.filter((x) => x.id !== d.id));
    if (selectedId === d.id) setSelectedId(null);
  }

  /* ---- Chats ----------------------------------------------------------- */

  async function addThread() {
    if (!selectedId) return;
    const { data, error } = await supabase
      .from("device_threads")
      .insert({
        device_id: selectedId,
        contact_name: "New contact",
        sort_order: threads.length ? Math.max(...threads.map((t) => t.sort_order)) + 1 : 0,
      })
      .select()
      .single();
    if (error || !data) return setError(error?.message ?? "Could not add the chat.");
    setThreads((prev) => [...prev, data as ThreadRow]);
  }

  function editThread(id: string, patch: Partial<ThreadRow>) {
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  async function saveThread(t: ThreadRow) {
    const { error } = await supabase
      .from("device_threads")
      .update({ contact_name: t.contact_name, contact_meta: t.contact_meta })
      .eq("id", t.id);
    if (error) setError(error.message);
    else flash("Chat saved.");
  }

  async function removeThread(t: ThreadRow) {
    if (!window.confirm(`Delete the chat with ${t.contact_name} and every message in it?`)) return;
    const { error } = await supabase.from("device_threads").delete().eq("id", t.id);
    if (error) return setError(error.message);
    setThreads((prev) => prev.filter((x) => x.id !== t.id));
    setMessages((prev) => {
      const next = { ...prev };
      delete next[t.id];
      return next;
    });
  }

  async function addMessage(t: ThreadRow) {
    const mine = messages[t.id] ?? [];
    const { data, error } = await supabase
      .from("device_messages")
      .insert({
        thread_id: t.id,
        is_them: true,
        body: "",
        sort_order: mine.length ? Math.max(...mine.map((m) => m.sort_order)) + 1 : 0,
      })
      .select()
      .single();
    if (error || !data) return setError(error?.message ?? "Could not add the message.");
    setMessages((prev) => ({ ...prev, [t.id]: [...(prev[t.id] ?? []), data as MessageRow] }));
  }

  function editMessage(threadId: string, id: string, patch: Partial<MessageRow>) {
    setMessages((prev) => ({
      ...prev,
      [threadId]: (prev[threadId] ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }

  async function saveMessage(m: MessageRow) {
    const { error } = await supabase
      .from("device_messages")
      .update({ is_them: m.is_them, body: m.body, sent_label: m.sent_label })
      .eq("id", m.id);
    if (error) setError(error.message);
    else flash("Message saved.");
  }

  async function removeMessage(m: MessageRow) {
    const { error } = await supabase.from("device_messages").delete().eq("id", m.id);
    if (error) return setError(error.message);
    setMessages((prev) => ({
      ...prev,
      [m.thread_id]: (prev[m.thread_id] ?? []).filter((x) => x.id !== m.id),
    }));
  }

  /* ---- Calls ----------------------------------------------------------- */

  async function addCall() {
    if (!selectedId) return;
    const { data, error } = await supabase
      .from("device_calls")
      .insert({
        device_id: selectedId,
        contact_name: "New contact",
        direction: "in",
        sort_order: calls.length ? Math.max(...calls.map((c) => c.sort_order)) + 1 : 0,
      })
      .select()
      .single();
    if (error || !data) return setError(error?.message ?? "Could not add the call.");
    setCalls((prev) => [...prev, data as CallRow]);
  }

  function editCall(id: string, patch: Partial<CallRow>) {
    setCalls((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  async function saveCall(c: CallRow) {
    const { error } = await supabase
      .from("device_calls")
      .update({
        contact_name: c.contact_name,
        contact_meta: c.contact_meta,
        direction: c.direction,
        duration_label: c.duration_label,
        called_label: c.called_label,
      })
      .eq("id", c.id);
    if (error) setError(error.message);
    else flash("Call saved.");
  }

  async function removeCall(c: CallRow) {
    const { error } = await supabase.from("device_calls").delete().eq("id", c.id);
    if (error) return setError(error.message);
    setCalls((prev) => prev.filter((x) => x.id !== c.id));
  }

  /* ---- Mail ------------------------------------------------------------ */

  async function addEmail() {
    if (!selectedId) return;
    const { data, error } = await supabase
      .from("device_emails")
      .insert({
        device_id: selectedId,
        from_name: "New sender",
        subject: "(no subject)",
        sort_order: emails.length ? Math.max(...emails.map((e) => e.sort_order)) + 1 : 0,
      })
      .select()
      .single();
    if (error || !data) return setError(error?.message ?? "Could not add the email.");
    setEmails((prev) => [...prev, data as EmailRow]);
  }

  function editEmail(id: string, patch: Partial<EmailRow>) {
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  async function saveEmail(e: EmailRow) {
    const { error } = await supabase
      .from("device_emails")
      .update({
        from_name: e.from_name,
        from_addr: e.from_addr,
        to_addr: e.to_addr,
        subject: e.subject,
        body: e.body,
        sent_label: e.sent_label,
        unread: e.unread,
      })
      .eq("id", e.id);
    if (error) setError(error.message);
    else flash("Email saved.");
  }

  async function removeEmail(e: EmailRow) {
    const { error } = await supabase.from("device_emails").delete().eq("id", e.id);
    if (error) return setError(error.message);
    setEmails((prev) => prev.filter((x) => x.id !== e.id));
  }

  /* ---- Files ----------------------------------------------------------- */

  async function addFile() {
    if (!selectedId) return;
    const { data, error } = await supabase
      .from("device_files")
      .insert({
        device_id: selectedId,
        folder: files[0]?.folder ?? "Documents",
        name: "untitled.txt",
        kind: "doc",
        sort_order: files.length ? Math.max(...files.map((f) => f.sort_order)) + 1 : 0,
      })
      .select()
      .single();
    if (error || !data) return setError(error?.message ?? "Could not add the file.");
    setFiles((prev) => [...prev, data as FileRow]);
  }

  function editFile(id: string, patch: Partial<FileRow>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }

  async function saveFile(f: FileRow) {
    const { error } = await supabase
      .from("device_files")
      .update({
        folder: f.folder,
        name: f.name,
        kind: f.kind,
        body: f.body,
        image_url: f.image_url,
        size_label: f.size_label,
      })
      .eq("id", f.id);
    if (error) setError(error.message);
    else flash("File saved.");
  }

  async function removeFile(f: FileRow) {
    const { error } = await supabase.from("device_files").delete().eq("id", f.id);
    if (error) return setError(error.message);
    setFiles((prev) => prev.filter((x) => x.id !== f.id));
  }

  /* ---- Render ----------------------------------------------------------- */

  if (loading) {
    return <p className="typewriter text-[11px] text-[var(--th-label)]">Opening the evidence locker…</p>;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* ---- The locker ---------------------------------------------- */}
      <aside className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => addDevice("phone")} className="btn btn-go btn-sm">
            + PHONE
          </button>
          <button type="button" onClick={() => addDevice("laptop")} className="btn btn-go btn-sm">
            + LAPTOP
          </button>
        </div>

        {devices.length === 0 && (
          <p className="typewriter text-[10px] leading-relaxed text-[var(--th-label)]">
            No devices yet. A phone opens on contact; a laptop asks for a password.
          </p>
        )}

        <ul className="flex flex-col gap-1.5">
          {devices.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => select(d.id)}
                aria-current={selectedId === d.id ? "true" : undefined}
                className={`w-full border px-3 py-2 text-left transition ${
                  selectedId === d.id
                    ? "border-[var(--th-danger)] bg-[var(--th-danger)]/10"
                    : "border-[var(--th-label)]/40 hover:border-[var(--th-label)]"
                }`}
              >
                <span className="typewriter block text-[8px] tracking-[0.2em] text-[var(--th-label)]">
                  {d.kind === "phone" ? "HANDSET" : "LAPTOP"}
                  {d.password ? " · LOCKED" : ""}
                </span>
                <span className="typewriter block text-[12px] text-[var(--th-ink)]">{d.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* ---- The device ---------------------------------------------- */}
      <section className="min-w-0">
        {error && (
          <p className="mb-3 border border-[var(--th-danger)]/50 bg-[var(--th-danger)]/10 p-2 font-mono text-[11px] text-[var(--th-danger)]">
            {error}
          </p>
        )}
        {note && (
          <p className="mb-3 font-mono text-[11px] text-[var(--th-ok)]" role="status">
            {note}
          </p>
        )}

        {!selected ? (
          <p className="typewriter text-[11px] text-[var(--th-label)]">
            Pick a device, or make one.
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {/* ---- Settings ------------------------------------------ */}
            <article className="paper grain p-5">
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="stamp rotate-[-4deg] text-[8px]">{selected.kind}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={saveDevice} disabled={busy} className="btn btn-primary btn-sm">
                      {busy ? "SAVING…" : "SAVE"}
                    </button>
                    <button type="button" onClick={() => removeDevice(selected)} className="btn btn-danger btn-sm">
                      DELETE
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className={LABEL}>LABEL — WHAT THE DESK CALLS IT</p>
                    <input
                      value={selected.label}
                      onChange={(e) => editDevice({ label: e.target.value })}
                      className={FIELD}
                    />
                  </div>
                  <div>
                    <p className={LABEL}>WHOSE IT IS</p>
                    <input
                      value={selected.owner_name ?? ""}
                      onChange={(e) => editDevice({ owner_name: e.target.value })}
                      placeholder="Richard Hale"
                      className={FIELD}
                    />
                  </div>
                </div>

                {storylines.length > 0 && (
                  <div className="mt-3">
                    <p className={LABEL}>STORYLINE</p>
                    <select
                      value={selected.storyline_id ?? ""}
                      onChange={(e) => editDevice({ storyline_id: e.target.value || null })}
                      className={SELECT}
                    >
                      <option value="">— none —</option>
                      {storylines.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* The password. Same posture as the lock's solution. */}
                <div className="mt-4 border-2 border-dashed border-[var(--th-danger)]/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-danger)]">
                      WHAT SIGNS IN — NEVER SENT TO A PLAYER
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="typewriter text-[9px] tracking-[0.14em] text-[var(--th-label)] underline"
                    >
                      {showPassword ? "HIDE" : "SHOW"}
                    </button>
                  </div>

                  <input
                    type={showPassword ? "text" : "password"}
                    value={selected.password ?? ""}
                    onChange={(e) => editDevice({ password: e.target.value })}
                    placeholder="Leave blank and it opens on contact"
                    className={FIELD}
                  />

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className={LABEL}>ATTEMPTS EACH</p>
                      <input
                        type="number"
                        min={1}
                        value={selected.max_attempts}
                        onChange={(e) =>
                          editDevice({ max_attempts: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className={FIELD}
                      />
                    </div>
                    <label className="flex items-end gap-2 pb-1">
                      <input
                        type="checkbox"
                        checked={selected.case_sensitive}
                        onChange={(e) => editDevice({ case_sensitive: e.target.checked })}
                      />
                      <span className="typewriter text-[11px] text-[var(--th-ink)]">
                        Case sensitive
                      </span>
                    </label>
                  </div>

                  <div className="mt-3">
                    <p className={LABEL}>ON THE LOCK SCREEN</p>
                    <input
                      value={selected.lock_hint ?? ""}
                      onChange={(e) => editDevice({ lock_hint: e.target.value })}
                      placeholder="Six digits."
                      className={FIELD}
                    />
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className={LABEL}>WHEN IT OPENS</p>
                      <input
                        value={selected.success_text ?? ""}
                        onChange={(e) => editDevice({ success_text: e.target.value })}
                        placeholder="Signed in."
                        className={FIELD}
                      />
                    </div>
                    <div>
                      <p className={LABEL}>WHEN IT DOES NOT</p>
                      <input
                        value={selected.failure_text}
                        onChange={(e) => editDevice({ failure_text: e.target.value })}
                        className={FIELD}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </article>

            {/* ---- Phone: chats ------------------------------------- */}
            {selected.kind === "phone" && (
              <>
                <Section title="CHATS" onAdd={addThread} addLabel="+ CHAT">
                  {threads.length === 0 && <Empty>No conversations on this handset yet.</Empty>}
                  {threads.map((t) => (
                    <article key={t.id} className="paper grain p-4">
                      <div className="relative z-10">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className={LABEL}>CONTACT</p>
                            <input
                              value={t.contact_name}
                              onChange={(e) => editThread(t.id, { contact_name: e.target.value })}
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>UNDER THE NAME</p>
                            <input
                              value={t.contact_meta ?? ""}
                              onChange={(e) => editThread(t.id, { contact_meta: e.target.value })}
                              placeholder="+1 703 555 0119"
                              className={FIELD}
                            />
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => saveThread(t)} className="btn btn-primary btn-sm">
                            SAVE CHAT
                          </button>
                          <button type="button" onClick={() => addMessage(t)} className="btn btn-go btn-sm">
                            + MESSAGE
                          </button>
                          <button type="button" onClick={() => removeThread(t)} className="btn btn-danger btn-sm">
                            DELETE
                          </button>
                        </div>

                        <ul className="mt-4 flex flex-col gap-3 border-t border-[var(--th-label)]/30 pt-3">
                          {(messages[t.id] ?? []).map((m) => (
                            <li key={m.id} className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
                              <div className="flex flex-col gap-2">
                                <select
                                  value={m.is_them ? "them" : "me"}
                                  onChange={(e) =>
                                    editMessage(t.id, m.id, { is_them: e.target.value === "them" })
                                  }
                                  className={SELECT}
                                >
                                  <option value="them">They said</option>
                                  <option value="me">Owner said</option>
                                </select>
                                <input
                                  value={m.sent_label ?? ""}
                                  onChange={(e) => editMessage(t.id, m.id, { sent_label: e.target.value })}
                                  placeholder="00:05"
                                  className={FIELD}
                                />
                              </div>
                              <div>
                                <textarea
                                  value={m.body}
                                  rows={2}
                                  onChange={(e) => editMessage(t.id, m.id, { body: e.target.value })}
                                  className={AREA}
                                />
                                <div className="mt-1 flex gap-2">
                                  <button type="button" onClick={() => saveMessage(m)} className="btn btn-primary btn-sm">
                                    SAVE
                                  </button>
                                  <button type="button" onClick={() => removeMessage(m)} className="btn btn-danger btn-sm">
                                    DELETE
                                  </button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  ))}
                </Section>

                {/* ---- Phone: calls ---------------------------------- */}
                <Section title="CALL LOG" onAdd={addCall} addLabel="+ CALL">
                  {calls.length === 0 && <Empty>No calls yet.</Empty>}
                  {calls.map((c) => (
                    <article key={c.id} className="paper grain p-4">
                      <div className="relative z-10 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className={LABEL}>CONTACT</p>
                          <input
                            value={c.contact_name}
                            onChange={(e) => editCall(c.id, { contact_name: e.target.value })}
                            className={FIELD}
                          />
                        </div>
                        <div>
                          <p className={LABEL}>UNDER THE NAME</p>
                          <input
                            value={c.contact_meta ?? ""}
                            onChange={(e) => editCall(c.id, { contact_meta: e.target.value })}
                            className={FIELD}
                          />
                        </div>
                        <div>
                          <p className={LABEL}>DIRECTION</p>
                          <select
                            value={c.direction}
                            onChange={(e) =>
                              editCall(c.id, { direction: e.target.value as CallRow["direction"] })
                            }
                            className={SELECT}
                          >
                            <option value="in">Incoming</option>
                            <option value="out">Outgoing</option>
                            <option value="missed">Missed</option>
                          </select>
                        </div>
                        <div>
                          <p className={LABEL}>WHEN</p>
                          <input
                            value={c.called_label ?? ""}
                            onChange={(e) => editCall(c.id, { called_label: e.target.value })}
                            placeholder="01:46"
                            className={FIELD}
                          />
                        </div>
                        <div>
                          <p className={LABEL}>HOW LONG</p>
                          <input
                            value={c.duration_label ?? ""}
                            onChange={(e) => editCall(c.id, { duration_label: e.target.value })}
                            placeholder="4 min 9 sec"
                            className={FIELD}
                          />
                        </div>
                        <div className="flex items-end gap-2">
                          <button type="button" onClick={() => saveCall(c)} className="btn btn-primary btn-sm">
                            SAVE
                          </button>
                          <button type="button" onClick={() => removeCall(c)} className="btn btn-danger btn-sm">
                            DELETE
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </Section>
              </>
            )}

            {/* ---- Laptop: mail and files ---------------------------- */}
            {selected.kind === "laptop" && (
              <>
                <Section title="MAIL" onAdd={addEmail} addLabel="+ EMAIL">
                  {emails.length === 0 && <Empty>The inbox is empty.</Empty>}
                  {emails.map((e) => (
                    <article key={e.id} className="paper grain p-4">
                      <div className="relative z-10">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className={LABEL}>FROM</p>
                            <input
                              value={e.from_name}
                              onChange={(ev) => editEmail(e.id, { from_name: ev.target.value })}
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>THEIR ADDRESS</p>
                            <input
                              value={e.from_addr ?? ""}
                              onChange={(ev) => editEmail(e.id, { from_addr: ev.target.value })}
                              placeholder="carter.d@cia.gov"
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>TO</p>
                            <input
                              value={e.to_addr ?? ""}
                              onChange={(ev) => editEmail(e.id, { to_addr: ev.target.value })}
                              className={FIELD}
                            />
                          </div>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                          <div>
                            <p className={LABEL}>SUBJECT</p>
                            <input
                              value={e.subject}
                              onChange={(ev) => editEmail(e.id, { subject: ev.target.value })}
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>WHEN</p>
                            <input
                              value={e.sent_label ?? ""}
                              onChange={(ev) => editEmail(e.id, { sent_label: ev.target.value })}
                              placeholder="23:41"
                              className={FIELD}
                            />
                          </div>
                        </div>

                        <div className="mt-3">
                          <p className={LABEL}>THE EMAIL</p>
                          <textarea
                            value={e.body ?? ""}
                            rows={5}
                            onChange={(ev) => editEmail(e.id, { body: ev.target.value })}
                            className={AREA}
                          />
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={e.unread}
                              onChange={(ev) => editEmail(e.id, { unread: ev.target.checked })}
                            />
                            <span className="typewriter text-[11px] text-[var(--th-ink)]">Unread</span>
                          </label>
                          <button type="button" onClick={() => saveEmail(e)} className="btn btn-primary btn-sm">
                            SAVE
                          </button>
                          <button type="button" onClick={() => removeEmail(e)} className="btn btn-danger btn-sm">
                            DELETE
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </Section>

                <Section title="FILES" onAdd={addFile} addLabel="+ FILE">
                  {files.length === 0 && <Empty>No files on this laptop.</Empty>}
                  {files.map((f) => (
                    <article key={f.id} className="paper grain p-4">
                      <div className="relative z-10">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className={LABEL}>FOLDER</p>
                            <input
                              value={f.folder}
                              onChange={(e) => editFile(f.id, { folder: e.target.value })}
                              placeholder="Photographs"
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>FILE NAME</p>
                            <input
                              value={f.name}
                              onChange={(e) => editFile(f.id, { name: e.target.value })}
                              className={FIELD}
                            />
                          </div>
                          <div>
                            <p className={LABEL}>KIND</p>
                            <select
                              value={f.kind}
                              onChange={(e) => editFile(f.id, { kind: e.target.value as FileRow["kind"] })}
                              className={SELECT}
                            >
                              <option value="doc">Document</option>
                              <option value="image">Photograph</option>
                              <option value="sheet">Spreadsheet</option>
                            </select>
                          </div>
                        </div>

                        {f.kind === "image" ? (
                          <div className="mt-3">
                            <ImageDrop
                              value={f.image_url}
                              prefix={`devices/${selected.id}`}
                              label="THE PHOTOGRAPH"
                              onChange={(url) => editFile(f.id, { image_url: url })}
                            />
                          </div>
                        ) : (
                          <div className="mt-3">
                            <p className={LABEL}>WHAT IS IN IT</p>
                            <textarea
                              value={f.body ?? ""}
                              rows={6}
                              onChange={(e) => editFile(f.id, { body: e.target.value })}
                              placeholder={"Line breaks are kept, so a ledger lines up."}
                              className={AREA}
                            />
                          </div>
                        )}

                        <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                          <div>
                            <p className={LABEL}>SIZE SHOWN</p>
                            <input
                              value={f.size_label ?? ""}
                              onChange={(e) => editFile(f.id, { size_label: e.target.value })}
                              placeholder="1.4 MB"
                              className={FIELD}
                            />
                          </div>
                          <div className="flex items-end gap-2">
                            <button type="button" onClick={() => saveFile(f)} className="btn btn-primary btn-sm">
                              SAVE
                            </button>
                            <button type="button" onClick={() => removeFile(f)} className="btn btn-danger btn-sm">
                              DELETE
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </Section>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/** A titled run of rows with its own add button. */
function Section({
  title,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  addLabel: string;
  onAdd: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--th-label)]/40 pb-2">
        <h3 className="typewriter text-[10px] tracking-[0.24em] text-[var(--th-label)]">{title}</h3>
        <button type="button" onClick={onAdd} className="btn btn-go btn-sm">
          {addLabel}
        </button>
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="typewriter text-[10px] text-[var(--th-label)]">{children}</p>;
}
