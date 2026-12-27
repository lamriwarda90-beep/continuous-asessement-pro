import React, { useState } from "react";

export type Criterion = {
  id: string;
  name: string;
  weight: number;
  archived?: boolean;
};

export type TermSettings = Record<string, Criterion[]>;

export const DEFAULT_CRITERIA: Criterion[] = [
  { id: "Participation", name: "Participation", weight: 3 },
  { id: "Speaking English", name: "Speaking English", weight: 3 },
  { id: "Copybook", name: "Copybook", weight: 2 },
  { id: "Project", name: "Project", weight: 2 },
  { id: "Behaviour", name: "Behaviour", weight: 4 },
  { id: "Homework", name: "Homework", weight: 2 },
  { id: "Classwork", name: "Classwork", weight: 4 },
];

export function defaultSettings(): TermSettings {
  const result: TermSettings = {};

  for (const t of ["Term 1", "Term 2", "Term 3"]) {
    result[t] = DEFAULT_CRITERIA.map((c) => ({ ...c }));
  }

  return result;
}

const normal = (name: string) => name.trim().toLowerCase();

const goodWeight = (w: number) => Number.isFinite(w) && w > 0 && w <= 20;

const round = (n: number) => Number(n.toFixed(6));

export function validCriteria(criteria: Criterion[]): boolean {
  if (!Array.isArray(criteria)) return false;

  const ids = new Set<string>();
  const names = new Set<string>();

  let total = 0;

  for (const c of criteria) {
    if (
      !c ||
      typeof c.id !== "string" ||
      !c.id.trim() ||
      ids.has(c.id) ||
      typeof c.name !== "string" ||
      !c.name.trim() ||
      !goodWeight(c.weight) ||
      (c.archived !== undefined && typeof c.archived !== "boolean")
    ) {
      return false;
    }

    ids.add(c.id);

    if (!c.archived) {
      const name = normal(c.name);

      if (names.has(name)) return false;

      names.add(name);
      total += c.weight;
    }
  }

  return names.size > 0 && Math.abs(total - 20) < 1e-6;
}

export function loadSettings(): TermSettings {
  const result = defaultSettings();

  const raw = localStorage.getItem("assessment-pro-settings-v1");

  try {
    const saved = JSON.parse(raw || "null");

    for (const t of Object.keys(result)) {
      if (validCriteria(saved?.[t])) {
        result[t] = saved[t];
      }
    }
  } catch {
    return result;
  }

  return result;
}

type Props = {
  criteria: Criterion[];
  term: string;
  onSave: (criteria: Criterion[]) => void;
};

type Draft = {
  base: string;
  rows: Criterion[];
  message: string;
};

const ICONS = {
  settings:
    "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zM14 10h4v4h-4zM8 16h4v4H8z",
  archive: "M3 4h18v5H3zM5 9v11h14V9m-9 4h4",
  restore: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  check: "m4 12 5 5L20 6",
  save: "M4 3h13l4 4v14H3V3zM7 3v6h9V3m-9 18v-8h10v8",
  chevron: "m6 9 6 6 6-6",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zm-4-11 3 3 5-5",
  hand: "M8 13V5a2 2 0 0 1 4 0v7-9a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v9c0 4-3 7-7 7h-2c-3 0-5-2-7-5l-2-3a2 2 0 0 1 3-2l3 3",
  message: "M21 11a8 8 0 0 1-8 8H9l-6 3 2-6a8 8 0 1 1 16-5z",
  book: "M12 5v16M3 3h5c2 0 4 1 4 3 0-2 2-3 4-3h5v16h-5c-2 0-4 1-4 2-1-1-3-2-5-2H3z",
  folder: "M3 5h7l2 3h9v12H3z",
  home: "m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7",
  pencil: "m4 16-1 5 5-1L21 7l-5-5L4 16zm10-12 5 5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01",
};

type IconName = keyof typeof ICONS;

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

const PALETTE: {
  color: string;
  bg: string;
  icon: IconName;
}[] = [
  {
    color: "#315b99",
    bg: "#e8efff",
    icon: "hand",
  },
  {
    color: "#7951a8",
    bg: "#f2eafa",
    icon: "message",
  },
  {
    color: "#238260",
    bg: "#e5f5ec",
    icon: "book",
  },
  {
    color: "#a47a28",
    bg: "#fff3db",
    icon: "folder",
  },
  {
    color: "#b05275",
    bg: "#fbe9f0",
    icon: "shield",
  },
  {
    color: "#287d91",
    bg: "#e4f3f7",
    icon: "home",
  },
  {
    color: "#b36b35",
    bg: "#fff0e3",
    icon: "pencil",
  },
];

function criterionStyle(c: Criterion, index: number) {
  const original = DEFAULT_CRITERIA.findIndex((d) => d.id === c.id);

  if (original >= 0) return PALETTE[original];

  const n = c.name.toLowerCase();

  if (n.includes("participation")) return PALETTE[0];
  if (n.includes("english") || n.includes("speaking")) return PALETTE[1];
  if (n.includes("copybook")) return PALETTE[2];
  if (n.includes("project") || n.includes("portfolio")) return PALETTE[3];
  if (n.includes("behaviour") || n.includes("behavior")) return PALETTE[4];
  if (n.includes("homework")) return PALETTE[5];
  if (n.includes("classwork")) return PALETTE[6];

  return PALETTE[index % PALETTE.length];
}

export default function AssessmentSettings({
  criteria = DEFAULT_CRITERIA,
  term,
  onSave,
}: Props) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  const [showArchived, setShowArchived] = useState(false);

  const [showGuide, setShowGuide] = useState(false);

  const base = JSON.stringify(criteria);

  const draft = drafts[term]?.base === base ? drafts[term] : undefined;

  const rows = draft?.rows ?? criteria;

  const active = rows.filter((c) => !c.archived);
  const archived = rows.filter((c) => c.archived);

  const total = active.reduce(
    (n, c) => n + (goodWeight(c.weight) ? c.weight : 0),
    0
  );

  const remaining = Math.abs(total - 20) < 1e-6 ? 0 : round(20 - total);

  const valid = validCriteria(rows);

  const dirty = JSON.stringify(rows) !== base;

  const names = active.map((c) => normal(c.name));

  const balance = active.some((c) => !goodWeight(c.weight))
    ? "Check the highlighted weights"
    : remaining === 0
    ? valid
      ? "All marks allocated correctly"
      : "Check the highlighted criteria"
    : (remaining > 0 ? "Add " : "Remove ") +
      Math.abs(remaining) +
      (Math.abs(remaining) === 1 ? " mark" : " marks");

  function edit(next: Criterion[], message = "", source = base) {
    setDrafts((prev) => ({
      ...prev,
      [term]: {
        base: source,
        rows: next,
        message,
      },
    }));
  }

  function update(c: Criterion, patch: Partial<Criterion>) {
    edit(rows.map((r) => (r.id === c.id ? { ...r, ...patch } : r)));
  }

  function move(i: number, by: number) {
    const next = rows.slice();

    const a = next.indexOf(active[i]);
    const b = next.indexOf(active[i + by]);

    if (a < 0 || b < 0) return;

    [next[a], next[b]] = [next[b], next[a]];

    edit(next);
  }

  function add() {
    const id =
      "criterion-" +
      Date.now().toString(36) +
      Math.random().toString(36).slice(2);

    edit([
      ...rows,
      {
        id,
        name: "",
        weight: remaining > 0 ? Math.min(1, remaining) : 1,
      },
    ]);
  }

  function asArchived(c: Criterion): Criterion {
    const saved = criteria.find((x) => x.id === c.id);

    return {
      ...c,
      archived: true,
      name: c.name.trim() || saved?.name || "Untitled criterion",
      weight: goodWeight(c.weight) ? c.weight : saved?.weight ?? 1,
    };
  }

  function archiveCriterion(c: Criterion) {
    if (
      !window.confirm(
        `Archive ${
          c.name || "this criterion"
        } for ${term}? Existing observations will be kept.`
      )
    ) {
      return;
    }

    update(c, asArchived(c));
    setShowArchived(true);
  }

  function defaults() {
    if (
      !window.confirm(
        `Restore the seven original criteria for ${term}? Custom criteria will be archived. Observations will be kept.`
      )
    ) {
      return;
    }

    const extra = rows
      .filter((c) => !DEFAULT_CRITERIA.some((d) => d.id === c.id))
      .map(asArchived);

    edit(
      [...DEFAULT_CRITERIA.map((c) => ({ ...c })), ...extra],
      "Default criteria selected."
    );
  }

  function save() {
    if (!valid || !dirty) return;

    if (
      !window.confirm(
        `Apply these settings to ${term}? This recalculates marks for this term and keeps existing observations.`
      )
    ) {
      return;
    }

    const cleaned = rows.map((c) => ({
      ...c,
      name: c.name.trim(),
    }));

    try {
      onSave(cleaned);

      edit(cleaned, `${term} settings applied.`, JSON.stringify(cleaned));
    } catch {
      edit(
        rows,
        "Could not apply changes. Check device storage and try again."
      );
    }
  }

  return (
    <div className="asp-settings">
      <style>{css}</style>

      {/* PAGE HEADER */}

      <header className="asp-header">
        <div className="asp-heading">
          <div className="asp-logo">
            <Icon name="settings" size={29} />
          </div>

          <div>
            <h1>Assessment Settings</h1>
            <p>Customise your assessment system</p>
          </div>
        </div>

        <span className="asp-term">{term}</span>
      </header>

      {/* MARK DISTRIBUTION */}

      <section className="asp-panel">
        <div className="asp-between">
          <div>
            <h2>Mark distribution</h2>

            <p className="asp-muted">
              {active.length} active · {archived.length} archived
            </p>
          </div>

          <div className={`asp-total ${valid ? "asp-good" : "asp-warning"}`}>
            {remaining === 0 ? 20 : round(total)}
            <small> / 20</small>
          </div>
        </div>

        <div
          className="asp-distribution"
          aria-label={`Allocated marks: ${round(total)} out of 20`}
        >
          {active.map((c, i) => {
            const style = criterionStyle(c, i);

            return (
              <span
                key={c.id}
                title={`${c.name}: ${c.weight} marks`}
                style={{
                  background: style.color,
                  width:
                    (goodWeight(c.weight)
                      ? (c.weight / Math.max(total, 20)) * 100
                      : 0) + "%",
                }}
              />
            );
          })}
        </div>

        <div
          className={`asp-balance ${
            valid ? "asp-balance-good" : "asp-balance-warning"
          }`}
          role="status"
        >
          <Icon name={valid ? "check" : "info"} />
          <strong>{balance}</strong>
        </div>

        <div className="asp-distribution-legend">
          {active.map((c, i) => (
            <div key={c.id}>
              <span
                className="asp-dot"
                style={{
                  background: criterionStyle(c, i).color,
                }}
              />

              <span>{c.name || "Untitled"}</span>

              <strong>{goodWeight(c.weight) ? round(c.weight * 5) : 0}%</strong>
            </div>
          ))}
        </div>

        <p className="asp-note">
          Changes apply to {term} only. Other terms remain unchanged.
        </p>
      </section>

      {/* QUICK GUIDE */}

      <section className="asp-guide">
        <button
          type="button"
          className="asp-section-toggle"
          aria-expanded={showGuide}
          onClick={() => setShowGuide((old) => !old)}
        >
          <Icon name="info" />

          <strong>How assessment settings work</strong>

          <span className={showGuide ? "asp-rotate" : ""}>
            <Icon name="chevron" />
          </span>
        </button>

        {showGuide && (
          <div className="asp-guide-content">
            <p>
              Each criterion contributes a specific number of marks to the final
              assessment mark out of 20.
            </p>

            <p>
              Use the plus and minus buttons to adjust weights by 0.5, or enter
              a value directly.
            </p>

            <p>
              The combined weight of all active criteria must equal exactly 20
              before you can save.
            </p>

            <p>
              Archiving a criterion keeps its existing observations but excludes
              it from mark calculations.
            </p>

            <p>
              Changing weights recalculates marks for the selected term without
              deleting observations.
            </p>
          </div>
        )}
      </section>

      {/* ACTIVE CRITERIA */}

      <div className="asp-section-heading">
        <div>
          <h2>Active criteria</h2>
          <p className="asp-muted">Edit names, weights and display order.</p>
        </div>

        <span className="asp-count">{active.length}</span>
      </div>

      <div className="asp-criteria">
        {active.map((c, i) => {
          const style = criterionStyle(c, i);

          const label = c.name.trim() || `Criterion ${i + 1}`;

          const error = !names[i]
            ? "Enter a criterion name."
            : names.indexOf(names[i]) !== names.lastIndexOf(names[i])
            ? "This criterion name is already in use."
            : "";

          const bad = !goodWeight(c.weight);

          const percent = bad ? 0 : round(c.weight * 5);

          return (
            <article
              className="asp-card"
              key={c.id}
              style={{
                borderLeftColor: style.color,
              }}
            >
              <div className="asp-card-main">
                <div
                  className="asp-criterion-icon"
                  style={{
                    color: style.color,
                    background: style.bg,
                  }}
                >
                  <Icon name={style.icon} size={23} />
                </div>

                <div className="asp-name">
                  <label htmlFor={`asp-name-${c.id}`}>Criterion {i + 1}</label>

                  <input
                    id={`asp-name-${c.id}`}
                    aria-label={`Criterion ${i + 1} name`}
                    aria-invalid={!!error}
                    placeholder="Criterion name"
                    value={c.name}
                    onChange={(e) =>
                      update(c, {
                        name: e.target.value,
                      })
                    }
                  />

                  <span
                    className="asp-percentage"
                    style={{ color: style.color }}
                  >
                    {percent}% of total mark
                  </span>
                </div>

                <div className="asp-weight-area">
                  <small>Weight</small>

                  <div className="asp-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease ${label}`}
                      disabled={!Number.isFinite(c.weight) || c.weight <= 0.5}
                      onClick={() =>
                        update(c, {
                          weight: Math.max(0.5, round(c.weight - 0.5)),
                        })
                      }
                    >
                      <Icon name="minus" size={17} />
                    </button>

                    <input
                      type="number"
                      step="any"
                      min="0"
                      max="20"
                      inputMode="decimal"
                      aria-invalid={bad}
                      aria-label={`Weight for ${label}`}
                      value={Number.isFinite(c.weight) ? c.weight : ""}
                      style={{ color: style.color }}
                      onChange={(e) =>
                        update(c, {
                          weight: e.currentTarget.valueAsNumber,
                        })
                      }
                    />

                    <button
                      type="button"
                      aria-label={`Increase ${label}`}
                      disabled={c.weight >= 20}
                      onClick={() =>
                        update(c, {
                          weight: Math.min(20, round((c.weight || 0) + 0.5)),
                        })
                      }
                    >
                      <Icon name="plus" size={17} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="asp-card-bottom">
                <div
                  className="asp-mini-track"
                  role="progressbar"
                  aria-label={`${label} contribution`}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    style={{
                      background: style.color,
                      width: `${percent}%`,
                    }}
                  />
                </div>

                <div className="asp-card-tools">
                  <button
                    type="button"
                    title="Move up"
                    aria-label={`Move ${label} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <Icon name="up" size={17} />
                  </button>

                  <button
                    type="button"
                    title="Move down"
                    aria-label={`Move ${label} down`}
                    disabled={i === active.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <Icon name="down" size={17} />
                  </button>

                  <button
                    type="button"
                    className="asp-archive-button"
                    aria-label={`Archive ${label}`}
                    onClick={() => archiveCriterion(c)}
                  >
                    <Icon name="archive" size={17} />
                    <span>Archive</span>
                  </button>
                </div>
              </div>

              {(error || bad) && (
                <div className="asp-field-error">
                  <Icon name="info" size={16} />

                  <span>
                    {error}{" "}
                    {bad && "Enter a weight greater than 0 and up to 20."}
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {!active.length && (
        <div className="asp-empty">
          <Icon name="settings" size={30} />
          <h3>No active criteria</h3>
          <p>Add a criterion or restore an archived one.</p>
        </div>
      )}

      {/* ADD CRITERION */}

      <button type="button" className="asp-add" onClick={add}>
        <Icon name="plus" size={22} />
        Add criterion
      </button>

      {/* ARCHIVED CRITERIA */}

      <section className="asp-panel">
        <button
          type="button"
          className="asp-section-toggle"
          aria-expanded={showArchived}
          onClick={() => setShowArchived((old) => !old)}
        >
          <div className="asp-archive-icon">
            <Icon name="archive" size={23} />
          </div>

          <div className="asp-toggle-title">
            <h2>Archived criteria</h2>

            <small>{archived.length} archived · Observations preserved</small>
          </div>

          <span className={showArchived ? "asp-rotate" : ""}>
            <Icon name="chevron" />
          </span>
        </button>

        {showArchived && (
          <div className="asp-archive-content">
            <p className="asp-note">
              Archived criteria are excluded from assessment marks. Restoring a
              criterion includes its weight again.
            </p>

            {archived.length === 0 && (
              <div className="asp-empty-archive">No archived criteria.</div>
            )}

            {archived.map((c) => (
              <div className="asp-archived-row" key={c.id}>
                <div>
                  <strong>{c.name}</strong>
                  <small>{c.weight} marks</small>
                </div>

                <button
                  type="button"
                  className="asp-restore"
                  onClick={() =>
                    update(c, {
                      archived: false,
                    })
                  }
                >
                  <Icon name="restore" size={17} />
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DEFAULT SETTINGS */}

      <section className="asp-panel asp-defaults">
        <div className="asp-defaults-info">
          <div className="asp-defaults-icon">
            <Icon name="restore" size={23} />
          </div>

          <div>
            <h2>Default settings</h2>

            <p className="asp-muted">
              Restore the seven original assessment criteria for {term}.
            </p>
          </div>
        </div>

        <button type="button" className="asp-default-button" onClick={defaults}>
          Restore defaults
        </button>
      </section>

      {/* SAVE SETTINGS */}

      <section className="asp-save-panel">
        <div className="asp-save-status">
          <div className={`asp-save-icon ${dirty ? "asp-unsaved-icon" : ""}`}>
            <Icon name={dirty ? "info" : "shield"} size={23} />
          </div>

          <div role="status">
            <strong>{dirty ? "Unsaved changes" : "Settings saved"}</strong>

            <small>
              {draft?.message ||
                (dirty ? balance : "Settings stored on this device.")}
            </small>
          </div>
        </div>

        <div className="asp-save-actions">
          <button
            type="button"
            className="asp-discard"
            disabled={!dirty}
            onClick={() => edit(criteria, "Changes discarded.")}
          >
            Discard changes
          </button>

          <button
            type="button"
            className="asp-save"
            disabled={!valid || !dirty}
            onClick={save}
          >
            <Icon name="save" size={19} />
            Save settings
          </button>
        </div>
      </section>

      <footer className="asp-footer">
        <Icon name="shield" size={15} />
        Assessment Pro · Offline assessment settings
      </footer>
    </div>
  );
}

// =============================================
// FINAL SETTINGS DESIGN
// =============================================

const css = `

.asp-settings {
  --ink: #243952;
  --muted: #728198;
  --border: #e0e7ef;
  --blue: #315b99;
  --green: #238260;
  color: var(--ink);
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  min-width: 0;
  container-type: inline-size;
}

.asp-settings * {
  box-sizing: border-box;
}

.asp-settings h1,
.asp-settings h2,
.asp-settings h3,
.asp-settings p {
  margin: 0;
}

.asp-settings svg {
  flex-shrink: 0;
}

.asp-settings button,
.asp-settings input {
  font-family: inherit;
  max-width: 100%;
}

.asp-settings button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  font-weight: 650;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    background .15s,
    transform .15s;
}

.asp-settings button:disabled {
  opacity: .4;
  cursor: not-allowed;
}

.asp-settings button:not(:disabled):active {
  transform: scale(.97);
}

.asp-settings button:focus-visible,
.asp-settings input:focus-visible {
  outline: 3px solid #92b5e7;
  outline-offset: 2px;
}

.asp-settings h2 {
  font-size: 16px;
  color: var(--ink);
}

.asp-muted {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
  margin-top: 5px !important;
}

.asp-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* HEADER */

.asp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 19px;
}

.asp-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.asp-logo {
  display: grid;
  place-items: center;
  width: 51px;
  height: 51px;
  flex-shrink: 0;
  background: #e6eefb;
  color: var(--blue);
  border-radius: 15px;
}

.asp-heading h1 {
  font-size: 25px;
  letter-spacing: -.7px;
  color: #203653;
}

.asp-heading p {
  font-size: 12px;
  color: var(--muted);
  margin-top: 5px;
}

.asp-term {
  background: #e8effb;
  color: var(--blue);
  border: 1px solid #d9e4f5;
  border-radius: 10px;
  padding: 9px 14px;
  font-size: 12px;
  font-weight: 750;
}

/* GENERAL PANELS */

.asp-panel {
  background: white;
  border: 1px solid var(--border);
  border-radius: 15px;
  padding: 17px;
  margin-bottom: 13px;
}

.asp-total {
  font-size: 31px;
  font-weight: 800;
  letter-spacing: -1px;
}

.asp-total small {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0;
  color: var(--muted);
}

.asp-good {
  color: var(--green);
}

.asp-warning {
  color: #a47a28;
}

/* MARK DISTRIBUTION */

.asp-distribution {
  display: flex;
  height: 13px;
  overflow: hidden;
  background: #edf1f6;
  border-radius: 20px;
  margin: 17px 0 13px;
}

.asp-distribution span {
  flex-shrink: 0;
  box-shadow: inset -2px 0 white;
  transition: width .2s;
}

.asp-balance {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 10px;
  font-size: 12px;
}

.asp-balance-good {
  color: #238260;
  background: #eaf7ef;
}

.asp-balance-warning {
  color: #966d23;
  background: #fff3dc;
}

.asp-distribution-legend {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  gap: 10px 20px;
  margin: 17px 0 13px;
}

.asp-distribution-legend > div {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  min-width: 0;
  color: #536b8b;
}

.asp-distribution-legend > div > span:nth-child(2) {
  flex: 1;
  overflow-wrap: anywhere;
}

.asp-distribution-legend strong {
  color: var(--ink);
}

.asp-dot {
  display: block;
  width: 9px;
  height: 9px;
  border-radius: 3px;
  flex-shrink: 0;
}

.asp-note {
  font-size: 11px;
  color: var(--muted);
  line-height: 1.7;
}

/* QUICK GUIDE */

.asp-guide {
  padding: 12px 15px;
  border: 1px solid #dbe5f4;
  background: #f0f5fc;
  border-radius: 12px;
  margin-bottom: 20px;
}

.asp-settings .asp-section-toggle {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--blue);
  padding: 0;
  min-height: 40px;
  text-align: left;
}

.asp-guide .asp-section-toggle strong {
  flex: 1;
  font-size: 13px;
}

.asp-section-toggle > span {
  display: flex;
  align-items: center;
  color: #7b8da5;
  transition: transform .2s;
}

.asp-rotate {
  transform: rotate(180deg);
}

.asp-guide-content {
  border-top: 1px solid #dbe5f4;
  margin-top: 10px;
  padding-top: 12px;
}

.asp-guide-content p {
  font-size: 12px;
  color: #536b8b;
  line-height: 1.8;
  margin-bottom: 9px;
}

.asp-guide-content p:last-child {
  margin-bottom: 0;
}

/* ACTIVE CRITERIA */

.asp-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 20px 0 12px;
}

.asp-section-heading h2 {
  font-size: 19px;
}

.asp-count {
  display: grid;
  place-items: center;
  width: 33px;
  height: 33px;
  border-radius: 10px;
  color: var(--blue);
  background: #e8effb;
  font-size: 14px;
  font-weight: 750;
}

.asp-criteria {
  display: grid;
  gap: 10px;
}

.asp-card {
  background: white;
  border: 1px solid var(--border);
  border-left: 4px solid var(--blue);
  border-radius: 13px;
  padding: 12px;
  min-width: 0;
}

.asp-card-main {
  display: grid;
  grid-template-columns:
    43px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
}

.asp-criterion-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 12px;
}

.asp-name {
  min-width: 0;
}

.asp-name label {
  display: block;
  font-size: 10px;
  font-weight: 600;
  color: var(--muted);
  margin-bottom: 3px;
}

.asp-settings .asp-name input {
  width: 100%;
  min-width: 0;
  padding: 7px 8px;
  min-height: 39px;
  background: #f5f7fb;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
  margin: 0;
}

.asp-settings .asp-name input:hover {
  border-color: #dce5f1;
}

.asp-percentage {
  display: block;
  font-size: 10px;
  font-weight: 650;
  margin-top: 5px;
}

/* WEIGHT STEPPER */

.asp-weight-area > small {
  display: block;
  text-align: center;
  color: var(--muted);
  font-size: 10px;
  margin-bottom: 6px;
}

.asp-stepper {
  display: flex;
  align-items: center;
  gap: 4px;
}

.asp-settings .asp-stepper button {
  display: grid;
  place-items: center;
  background: #edf2f9;
  color: #536b8b;
  border: 1px solid #e0e7ef;
  border-radius: 9px;
  width: 44px;
  height: 44px;
  padding: 0;
}

.asp-settings .asp-stepper input {
  width: 58px;
  min-width: 0;
  height: 44px;
  border: 1px solid #e0e7ef;
  border-radius: 9px;
  background: white;
  text-align: center;
  padding: 5px;
  font-size: 18px;
  font-weight: 800;
  appearance: textfield;
  margin: 0;
}

.asp-stepper input::-webkit-inner-spin-button,
.asp-stepper input::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.asp-settings input[aria-invalid="true"] {
  background: #fff3f5;
  border-color: #d88b9b;
}

/* CRITERION TOOLS */

.asp-card-bottom {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 11px;
  padding-top: 10px;
  border-top: 1px solid #eef2f6;
}

.asp-mini-track {
  flex: 1;
  height: 6px;
  min-width: 25px;
  background: #edf1f6;
  border-radius: 10px;
  overflow: hidden;
}

.asp-mini-track > div {
  height: 100%;
  border-radius: 10px;
  transition: width .2s;
}

.asp-card-tools {
  display: flex;
  align-items: center;
  gap: 5px;
}

.asp-settings .asp-card-tools button {
  min-width: 40px;
  min-height: 40px;
  padding: 8px;
  background: #f3f6fa;
  border: 1px solid #e4eaf1;
  color: #657a95;
  border-radius: 8px;
  font-size: 11px;
}

.asp-settings .asp-card-tools .asp-archive-button {
  color: #a47a28;
  background: #fff5e5;
  border-color: #f4e5c9;
  padding: 8px 11px;
}

.asp-field-error {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  line-height: 1.6;
  color: #b84c63;
  background: #fff0f3;
  padding: 9px;
  border-radius: 8px;
  margin-top: 10px;
}

/* ADD CRITERION */

.asp-settings .asp-add {
  width: 100%;
  min-height: 49px;
  border: 1.5px dashed #a9bdd8;
  border-radius: 11px;
  background: #edf3fd;
  color: var(--blue);
  font-size: 13px;
  margin: 12px 0 19px;
}

/* ARCHIVED CRITERIA */

.asp-archive-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  background: #edf1f6;
  color: #748398;
  border-radius: 11px;
}

.asp-toggle-title {
  flex: 1;
  min-width: 0;
}

.asp-toggle-title small {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-top: 4px;
}

.asp-archive-content {
  margin-top: 14px;
  border-top: 1px solid var(--border);
  padding-top: 13px;
}

.asp-archived-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf1f6;
}

.asp-archived-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.asp-archived-row strong {
  display: block;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.asp-archived-row small {
  display: block;
  color: var(--muted);
  font-size: 11px;
  margin-top: 4px;
}

.asp-settings .asp-restore {
  background: #e5f5ec;
  color: #238260;
  border: 1px solid #d0eadc;
  border-radius: 9px;
  padding: 10px 13px;
  min-height: 42px;
  font-size: 12px;
}

.asp-empty-archive {
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  padding: 19px 10px 8px;
}

/* DEFAULT SETTINGS */

.asp-defaults {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 13px;
}

.asp-defaults-info {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: 1;
  min-width: 200px;
}

.asp-defaults-icon {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #f0eafa;
  color: #7951a8;
  border-radius: 11px;
}

.asp-settings .asp-default-button {
  min-height: 43px;
  padding: 10px 14px;
  background: #f3f6fa;
  color: #536b8b;
  border: 1px solid var(--border);
  border-radius: 9px;
  font-size: 12px;
}

/* SAVE PANEL */

.asp-save-panel {
  position: sticky;
  bottom: 8px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  background: white;
  border: 1px solid #dce5f1;
  border-radius: 15px;
  padding: 14px;
  box-shadow: 0 4px 20px #24395212;
  margin-top: 20px;
}

.asp-save-status {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 180px;
}

.asp-save-icon {
  display: grid;
  place-items: center;
  width: 41px;
  height: 41px;
  border-radius: 11px;
  background: #e5f5ec;
  color: #238260;
  flex-shrink: 0;
}

.asp-unsaved-icon {
  background: #fff3db;
  color: #a47a28;
}

.asp-save-status strong {
  display: block;
  font-size: 13px;
}

.asp-save-status small {
  display: block;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
  margin-top: 4px;
}

.asp-save-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.asp-save-actions button {
  min-height: 45px;
  padding: 12px 15px;
  border-radius: 10px;
  font-size: 12px;
}

.asp-settings .asp-discard {
  color: #657a95;
  background: #f2f5fa;
  border: 1px solid var(--border);
}

.asp-settings .asp-save {
  background: var(--blue);
  color: white;
  border: 1px solid var(--blue);
}

.asp-settings .asp-save:hover:not(:disabled) {
  background: #254b85;
}

/* EMPTY STATE */

.asp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  text-align: center;
  padding: 27px 14px;
  background: white;
  border: 1px dashed var(--border);
  border-radius: 13px;
  color: #748398;
}

.asp-empty h3 {
  color: var(--ink);
  font-size: 15px;
}

.asp-empty p {
  font-size: 12px;
}

/* FOOTER */

.asp-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: var(--muted);
  font-size: 11px;
  padding: 20px 8px 6px;
  text-align: center;
}

/* TABLET RESPONSIVENESS */

@container (max-width: 650px) {
  .asp-heading h1 {
    font-size: 22px;
  }

  .asp-card-main {
    gap: 8px;
  }

  .asp-save-panel {
    position: static;
  }

  .asp-save-actions {
    width: 100%;
  }

  .asp-save-actions button {
    flex: 1;
  }
}

/* MOBILE RESPONSIVENESS */

@container (max-width: 420px) {
  .asp-heading h1 {
    font-size: 20px;
  }

  .asp-logo {
    width: 44px;
    height: 44px;
  }

  .asp-panel {
    padding: 13px;
  }

  .asp-card {
    padding: 10px;
  }

  .asp-card-main {
    grid-template-columns:
      39px minmax(0, 1fr);
  }

  .asp-criterion-icon {
    width: 39px;
    height: 39px;
  }

  .asp-weight-area {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 5px;
  }

  .asp-weight-area > small {
    margin: 0;
    font-size: 12px;
  }

  .asp-stepper input {
    width: 62px;
  }

  .asp-distribution-legend {
    gap: 9px 10px;
  }

  .asp-distribution-legend > div {
    font-size: 10px;
  }

  .asp-card-bottom {
    gap: 8px;
  }

  .asp-defaults-info {
    min-width: 100%;
  }

  .asp-default-button {
    width: 100%;
  }

  .asp-total {
    font-size: 27px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .asp-settings * {
    transition: none !important;
  }
}

`;
