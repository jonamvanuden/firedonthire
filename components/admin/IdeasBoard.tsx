"use client";

import { useMemo, useRef, useState } from "react";
import "./ideas-board.css";

export type BoardIdea = {
  id: number | string;
  title: string;
  notes: string;
  stage: Stage;
  order: number;
  narrative: number | string | null;
  category: number | string | null;
  priority: "low" | "medium" | "high";
  targetDate: string | null;
  post: number | string | null;
  source: string;
};
export type BoardNarrative = { id: number | string; name: string; slug: string; color: string };

type Stage = "inbox" | "shaping" | "drafting" | "scheduled" | "published" | "parked";

const COLUMNS: { key: Stage; label: string; hint: string }[] = [
  { key: "inbox", label: "💭 Brain dump", hint: "Raw ideas" },
  { key: "shaping", label: "🧩 Shaping", hint: "Angle & outline" },
  { key: "drafting", label: "✍️ Drafting", hint: "Being written" },
  { key: "scheduled", label: "📅 Scheduled", hint: "Ready, has a date" },
  { key: "published", label: "🚀 Published", hint: "Live" },
  { key: "parked", label: "🅿️ Parked", hint: "Not now" },
];

export type BoardCategory = { id: number | string; name: string; color: string };

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`/api/ideas${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.errors?.[0]?.message || data?.error || `Request failed (${res.status})`);
  return data;
}

export default function IdeasBoard({
  initialIdeas,
  narratives,
  categories,
}: {
  initialIdeas: BoardIdea[];
  narratives: BoardNarrative[];
  categories: BoardCategory[];
}) {
  const [ideas, setIdeas] = useState(initialIdeas);
  const [dump, setDump] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<BoardIdea["id"] | null>(null);
  const [drop, setDrop] = useState<{ stage: Stage; beforeId: BoardIdea["id"] | null } | null>(null);
  const [editing, setEditing] = useState<BoardIdea | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [showParked, setShowParked] = useState(false);
  const dumpRef = useRef<HTMLTextAreaElement>(null);

  const narrativeById = useMemo(() => new Map(narratives.map((n) => [String(n.id), n])), [narratives]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [String(c.id), c])), [categories]);

  const byStage = useMemo(() => {
    const m = new Map<Stage, BoardIdea[]>(COLUMNS.map((c) => [c.key, []]));
    for (const i of ideas) {
      if (filter !== "all" && String(i.narrative) !== filter) continue;
      m.get(i.stage)?.push(i);
    }
    for (const list of m.values()) list.sort((a, b) => a.order - b.order);
    return m;
  }, [ideas, filter]);

  const flash = (e: unknown) => {
    setError(e instanceof Error ? e.message : String(e));
    setTimeout(() => setError(null), 4000);
  };

  /* ---------- brain dump ---------- */
  async function saveDump() {
    const lines = dump
      .split("\n")
      .map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s+/, "").trim())
      .filter(Boolean);
    if (!lines.length) return;
    setSaving(true);
    try {
      let top = Math.min(0, ...ideas.filter((i) => i.stage === "inbox").map((i) => i.order));
      const created: BoardIdea[] = [];
      // reverse so the first line ends up on top
      for (const line of [...lines].reverse()) {
        top -= 1000;
        const [title, ...rest] = line.split(/\s+[—–-]{1,2}\s+|:\s+/);
        const { doc } = await api("", {
          method: "POST",
          body: JSON.stringify({
            title: title.slice(0, 160),
            notes: rest.join(" — "),
            stage: "inbox",
            order: top,
            source: "admin",
            narrative: filter !== "all" ? (Number.isNaN(Number(filter)) ? filter : Number(filter)) : undefined,
          }),
        });
        created.push({
          id: doc.id,
          title: doc.title,
          notes: doc.notes ?? "",
          stage: "inbox",
          order: doc.order,
          narrative: doc.narrative ?? null,
          category: null,
          priority: doc.priority ?? "medium",
          targetDate: null,
          post: null,
          source: "admin",
        });
      }
      setIdeas((prev) => [...created, ...prev]);
      setDump("");
      dumpRef.current?.focus();
    } catch (e) {
      flash(e);
    } finally {
      setSaving(false);
    }
  }

  /* ---------- drag & drop ---------- */
  function onDropTo(stage: Stage, beforeId: BoardIdea["id"] | null) {
    const dragged = ideas.find((i) => i.id === dragId);
    setDrop(null);
    setDragId(null);
    if (!dragged) return;

    const list = ideas.filter((i) => i.stage === stage && i.id !== dragged.id).sort((a, b) => a.order - b.order);
    const idx = beforeId == null ? list.length : list.findIndex((i) => i.id === beforeId);
    const prev = list[idx - 1]?.order;
    const next = list[idx]?.order;
    const order =
      prev == null && next == null ? 0 : prev == null ? next! - 1000 : next == null ? prev + 1000 : (prev + next) / 2;

    if (dragged.stage === stage && dragged.order === order) return;
    const before = ideas;
    setIdeas((all) => all.map((i) => (i.id === dragged.id ? { ...i, stage, order } : i)));
    api(`/${dragged.id}`, { method: "PATCH", body: JSON.stringify({ stage, order }) }).catch((e) => {
      setIdeas(before);
      flash(e);
    });
  }

  /* ---------- edit panel ---------- */
  async function saveEdit(patch: Partial<BoardIdea>) {
    if (!editing) return;
    const updated = { ...editing, ...patch };
    setEditing(updated);
    setIdeas((all) => all.map((i) => (i.id === updated.id ? updated : i)));
    try {
      await api(`/${updated.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: updated.title,
          notes: updated.notes,
          narrative: updated.narrative || null,
          category: updated.category || null,
          priority: updated.priority,
          targetDate: updated.targetDate || null,
          stage: updated.stage,
        }),
      });
    } catch (e) {
      flash(e);
    }
  }

  async function removeIdea(id: BoardIdea["id"]) {
    if (!confirm("Delete this idea?")) return;
    const before = ideas;
    setIdeas((all) => all.filter((i) => i.id !== id));
    setEditing(null);
    api(`/${id}`, { method: "DELETE" }).catch((e) => {
      setIdeas(before);
      flash(e);
    });
  }

  async function toPost(idea: BoardIdea) {
    try {
      const { postId } = await api(`/${idea.id}/to-post`, { method: "POST" });
      setIdeas((all) => all.map((i) => (i.id === idea.id ? { ...i, post: postId, stage: "drafting" } : i)));
      window.location.href = `/admin/collections/posts/${postId}`;
    } catch (e) {
      flash(e);
    }
  }

  const columns = COLUMNS.filter((c) => showParked || c.key !== "parked");
  const total = ideas.length;
  const inbox = byStage.get("inbox")?.length ?? 0;

  return (
    <div className="ib">
      <header className="ib-head">
        <div>
          <h1>Ideas board</h1>
          <p className="ib-muted">
            {total} ideas · {inbox} in the brain dump. Drag cards to move them along the roadmap.
          </p>
        </div>
        <div className="ib-filters">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by narrative">
            <option value="all">All narratives</option>
            {narratives.map((n) => (
              <option key={n.id} value={String(n.id)}>
                {n.name}
              </option>
            ))}
          </select>
          <label className="ib-toggle">
            <input type="checkbox" checked={showParked} onChange={(e) => setShowParked(e.target.checked)} /> Show parked
          </label>
        </div>
      </header>

      <div className="ib-dump">
        <textarea
          ref={dumpRef}
          value={dump}
          onChange={(e) => setDump(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              saveDump();
            }
          }}
          rows={3}
          placeholder={
            "What's on your mind? One idea per line…\n" +
            "e.g. Why AI agents fail in month 2 — onboarding is the real problem"
          }
        />
        <div className="ib-dump-actions">
          <span className="ib-muted">
            ⌘/Ctrl + Enter to save · “Title — notes” splits into title and notes
          </span>
          <button className="ib-btn ib-primary" onClick={saveDump} disabled={saving || !dump.trim()}>
            {saving ? "Saving…" : "Dump it 💭"}
          </button>
        </div>
      </div>

      {error && <div className="ib-error">{error}</div>}

      <div className="ib-board" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(240px, 1fr))` }}>
        {columns.map((col) => {
          const list = byStage.get(col.key) ?? [];
          const isOver = drop?.stage === col.key;
          return (
            <section
              key={col.key}
              className={`ib-col ${isOver ? "over" : ""}`}
              onDragOver={(e) => {
                if (dragId == null) return;
                e.preventDefault();
                if (!drop || drop.stage !== col.key) setDrop({ stage: col.key, beforeId: null });
              }}
              onDrop={(e) => {
                e.preventDefault();
                onDropTo(col.key, drop?.stage === col.key ? drop.beforeId : null);
              }}
            >
              <div className="ib-col-head">
                <span>{col.label}</span>
                <span className="ib-count">{list.length}</span>
              </div>
              <p className="ib-col-hint">{col.hint}</p>

              <div className="ib-list">
                {list.map((idea) => {
                  const n = idea.narrative != null ? narrativeById.get(String(idea.narrative)) : undefined;
                  return (
                    <div key={idea.id}>
                      {drop?.stage === col.key && drop.beforeId === idea.id && <div className="ib-drop-line" />}
                      <article
                        className={`ib-card prio-${idea.priority} ${dragId === idea.id ? "dragging" : ""}`}
                        draggable
                        onDragStart={(e) => {
                          setDragId(idea.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", String(idea.id));
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setDrop(null);
                        }}
                        onDragOver={(e) => {
                          if (dragId == null) return;
                          e.preventDefault();
                          e.stopPropagation();
                          const r = e.currentTarget.getBoundingClientRect();
                          const before = e.clientY < r.top + r.height / 2;
                          const idx = list.findIndex((i) => i.id === idea.id);
                          const beforeId = before ? idea.id : list[idx + 1]?.id ?? null;
                          if (drop?.stage !== col.key || drop.beforeId !== beforeId)
                            setDrop({ stage: col.key, beforeId });
                        }}
                        onClick={() => setEditing(idea)}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setEditing(idea)}
                      >
                        <h3>{idea.title}</h3>
                        {idea.notes && <p>{idea.notes}</p>}
                        <div className="ib-chips">
                          {n && <span className={`ib-chip c-${n.color}`}>{n.name}</span>}
                          {idea.category != null && categoryById.get(String(idea.category)) && (
                            <span className="ib-chip">{categoryById.get(String(idea.category))!.name}</span>
                          )}
                          {idea.targetDate && (
                            <span className="ib-chip">
                              📅{" "}
                              {new Date(idea.targetDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                            </span>
                          )}
                          {idea.post && <span className="ib-chip">📝 post</span>}
                          {idea.source === "claude" && <span className="ib-chip">via Claude</span>}
                        </div>
                      </article>
                    </div>
                  );
                })}
                {isOver && drop?.beforeId == null && <div className="ib-drop-line" />}
                {list.length === 0 && !isOver && <div className="ib-empty">Drop ideas here</div>}
              </div>
            </section>
          );
        })}
      </div>

      {editing && (
        <EditPanel
          idea={editing}
          narratives={narratives}
          categories={categories}
          onClose={() => setEditing(null)}
          onSave={saveEdit}
          onDelete={() => removeIdea(editing.id)}
          onToPost={() => toPost(editing)}
        />
      )}
    </div>
  );
}

function EditPanel({
  idea,
  narratives,
  categories,
  onClose,
  onSave,
  onDelete,
  onToPost,
}: {
  idea: BoardIdea;
  narratives: BoardNarrative[];
  categories: BoardCategory[];
  onClose: () => void;
  onSave: (p: Partial<BoardIdea>) => void;
  onDelete: () => void;
  onToPost: () => void;
}) {
  const [title, setTitle] = useState(idea.title);
  const [notes, setNotes] = useState(idea.notes);

  return (
    <>
      <div className="ib-scrim" onClick={onClose} />
      <aside className="ib-panel" role="dialog" aria-label="Edit idea">
        <div className="ib-panel-head">
          <span className="ib-muted">Idea</span>
          <button className="ib-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <input
          className="ib-title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && title !== idea.title && onSave({ title: title.trim() })}
        />
        <label>
          Notes / outline
          <textarea
            rows={10}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== idea.notes && onSave({ notes })}
            placeholder="Angle, key points, examples, sources…"
          />
        </label>

        <div className="ib-panel-grid">
          <label>
            Stage
            <select value={idea.stage} onChange={(e) => onSave({ stage: e.target.value as Stage })}>
              {COLUMNS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select value={idea.priority} onChange={(e) => onSave({ priority: e.target.value as BoardIdea["priority"] })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Narrative
            <select
              value={idea.narrative != null ? String(idea.narrative) : ""}
              onChange={(e) => {
                const n = narratives.find((x) => String(x.id) === e.target.value);
                onSave({ narrative: n ? n.id : null });
              }}
            >
              <option value="">—</option>
              {narratives.map((n) => (
                <option key={n.id} value={String(n.id)}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select
              value={idea.category != null ? String(idea.category) : ""}
              onChange={(e) => {
                const c = categories.find((x) => String(x.id) === e.target.value);
                onSave({ category: c ? c.id : null });
              }}
            >
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Target date
            <input
              type="date"
              value={idea.targetDate ? idea.targetDate.slice(0, 10) : ""}
              onChange={(e) =>
                onSave({ targetDate: e.target.value ? new Date(e.target.value + "T09:00:00").toISOString() : null })
              }
            />
          </label>
        </div>

        <div className="ib-panel-actions">
          {idea.post ? (
            <a className="ib-btn ib-primary" href={`/admin/collections/posts/${idea.post}`}>
              Open draft post →
            </a>
          ) : (
            <button className="ib-btn ib-primary" onClick={onToPost}>
              ✍️ Turn into draft post
            </button>
          )}
          <a className="ib-btn" href={`/admin/collections/ideas/${idea.id}`}>
            Full editor
          </a>
          <button className="ib-btn ib-danger" onClick={onDelete}>
            Delete
          </button>
        </div>
      </aside>
    </>
  );
}
