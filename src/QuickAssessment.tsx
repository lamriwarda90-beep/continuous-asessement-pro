import React, { useState, useEffect } from "react";
import { Criterion, DEFAULT_CRITERIA } from "./AssessmentSettings";

type Observation = {
  criterion: string;
  positive: boolean;
  date: string;
  term: string;
};

type Pupil = {
  id: string;
  name: string;
  records: Observation[];
};

type Props = {
  pupils: Pupil[];
  term: string;
  criteria?: Criterion[];
  onRecord: (ids: string[], criterion: string, positive: boolean) => void;
  onUndo: (id: string, criterion: string) => void;
};

type Mode = "positive" | "negative" | "absent" | "exceptions" | "undo";

type Filter = "all" | "remaining" | "assessed" | "absent";

const MODES: {
  id: Mode;
  label: string;
  icon: string;
  help: string;
}[] = [
  {
    id: "positive",
    label: "Positive",
    icon: "✓",
    help: "Tap a pupil's name to record a positive observation.",
  },
  {
    id: "negative",
    label: "Negative",
    icon: "✕",
    help: "Tap a pupil's name to record a negative observation.",
  },
  {
    id: "absent",
    label: "Attendance",
    icon: "−",
    help: "Tap a pupil's name to mark them absent or present.",
  },
  {
    id: "exceptions",
    label: "Exceptions",
    icon: "⚑",
    help: "Select exceptions before applying a whole-class action.",
  },
  {
    id: "undo",
    label: "Undo",
    icon: "↶",
    help: "Tap a pupil's name to remove their latest observation for this criterion and term.",
  },
];

const PALETTE = [
  { color: "#315b99", bg: "#e8efff", icon: "✋" },
  { color: "#7951a8", bg: "#f2eafa", icon: "💬" },
  { color: "#238260", bg: "#e5f5ec", icon: "📖" },
  { color: "#a47a28", bg: "#fff3db", icon: "📁" },
  { color: "#b05275", bg: "#fbe9f0", icon: "☆" },
  { color: "#287d91", bg: "#e4f3f7", icon: "⌂" },
  { color: "#b36b35", bg: "#fff0e3", icon: "✎" },
];

function criterionStyle(name: string, index: number) {
  const n = name.toLowerCase();

  if (n.includes("participation")) return PALETTE[0];
  if (n.includes("english") || n.includes("speaking")) return PALETTE[1];
  if (n.includes("copybook")) return PALETTE[2];
  if (n.includes("project") || n.includes("portfolio")) return PALETTE[3];
  if (n.includes("behaviour") || n.includes("behavior")) return PALETTE[4];
  if (n.includes("homework")) return PALETTE[5];
  if (n.includes("classwork")) return PALETTE[6];

  return PALETTE[index % PALETTE.length];
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export default function QuickAssessment({
  pupils,
  term,
  criteria = DEFAULT_CRITERIA,
  onRecord,
  onUndo,
}: Props) {
  const [criterionId, setCriterionId] = useState("");
  const [mode, setMode] = useState<Mode>("positive");
  const [absent, setAbsent] = useState<string[]>([]);
  const [exceptions, setExceptions] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState("Ready to assess");
  const [feedback, setFeedback] = useState("neutral");
  const [showBulk, setShowBulk] = useState(false);
  const [showCriteria, setShowCriteria] = useState(true);
  const [compact, setCompact] = useState(false);

  const activeCriteria = criteria.filter((c) => !c.archived);

  const criterion =
    activeCriteria.find((c) => c.id === criterionId) || activeCriteria[0];

  const currentMode = MODES.find((m) => m.id === mode)!;

  const classKey = JSON.stringify(pupils.map((p) => p.id).sort());

  useEffect(() => {
    setAbsent([]);
    setExceptions([]);
    setSearch("");
    setFilter("all");
    setMode("positive");
    setMessage("Ready to assess");
    setFeedback("neutral");
  }, [term, classKey]);

  useEffect(() => {
    setExceptions([]);
  }, [criterion?.id]);

  function notify(text: string, type = "neutral") {
    setMessage(text);
    setFeedback(type);
  }

  const today = new Date().toDateString();

  function termRecords(pupil: Pupil) {
    return pupil.records.filter(
      (r) => r.criterion === criterion?.id && r.term === term
    );
  }

  function todayRecords(pupil: Pupil) {
    return termRecords(pupil).filter(
      (r) => new Date(r.date).toDateString() === today
    );
  }

  const presentPupils = pupils.filter((p) => !absent.includes(p.id));

  const exceptionPupils = presentPupils.filter((p) =>
    exceptions.includes(p.id)
  );

  const eligiblePupils = presentPupils.filter(
    (p) => !exceptions.includes(p.id)
  );

  const assessedToday = presentPupils.filter(
    (p) => todayRecords(p).length > 0
  ).length;

  const remainingToday = presentPupils.length - assessedToday;

  const dailyCount = pupils.reduce((sum, p) => sum + todayRecords(p).length, 0);

  const positiveCount = pupils.reduce(
    (sum, p) => sum + todayRecords(p).filter((r) => r.positive).length,
    0
  );

  const negativeCount = dailyCount - positiveCount;

  const absentCount = pupils.length - presentPupils.length;

  const coverage = presentPupils.length
    ? Math.round((assessedToday / presentPupils.length) * 100)
    : 0;

  function recordPupil(pupil: Pupil, positive: boolean) {
    if (!criterion) {
      notify("Select an active criterion.");
      return;
    }

    if (absent.includes(pupil.id)) {
      notify(`${pupil.name} is absent.`);
      return;
    }

    onRecord([pupil.id], criterion.id, positive);

    notify(
      `${pupil.name} · ${positive ? "Positive" : "Negative"} recorded`,
      positive ? "positive" : "negative"
    );
  }

  function toggleAbsent(pupil: Pupil) {
    const wasAbsent = absent.includes(pupil.id);

    setAbsent((old) => toggle(old, pupil.id));

    setExceptions((old) => old.filter((id) => id !== pupil.id));

    notify(
      `${pupil.name} · ${wasAbsent ? "Present" : "Absent — no mark deducted"}`
    );
  }

  function undoPupil(pupil: Pupil) {
    if (!criterion) return;

    const records = termRecords(pupil);

    if (!records.length) {
      notify(`${pupil.name}: Nothing to undo.`);
      return;
    }

    const latest = records[records.length - 1];

    if (
      new Date(latest.date).toDateString() !== today &&
      !window.confirm(
        `Remove an observation from a previous day for ${pupil.name}?`
      )
    ) {
      return;
    }

    onUndo(pupil.id, criterion.id);

    notify(`${pupil.name} · Latest observation removed`);
  }

  function assess(pupil: Pupil) {
    if (mode === "absent") {
      toggleAbsent(pupil);
      return;
    }

    if (mode === "undo") {
      undoPupil(pupil);
      return;
    }

    if (!criterion) return;

    if (absent.includes(pupil.id)) {
      notify(`${pupil.name} is absent.`);
      return;
    }

    if (mode === "exceptions") {
      const selected = exceptions.includes(pupil.id);

      setExceptions((old) => toggle(old, pupil.id));

      notify(
        `${pupil.name} · ${
          selected ? "Exception removed" : "Exception selected"
        }`,
        "exception"
      );

      return;
    }

    recordPupil(pupil, mode === "positive");
  }

  function assessAll(positive: boolean) {
    if (!criterion || !eligiblePupils.length) return;

    const ids = eligiblePupils.map((p) => p.id);

    if (
      !window.confirm(
        `Record ${positive ? "positive" : "negative"} ${
          criterion.name
        } observations for ${ids.length} pupils?`
      )
    ) {
      return;
    }

    onRecord(ids, criterion.id, positive);

    setExceptions([]);

    notify(
      `${ids.length} ${
        positive ? "positive" : "negative"
      } observations recorded`,
      positive ? "positive" : "negative"
    );
  }

  function mixedAssessment() {
    if (!criterion || !presentPupils.length) return;

    const positiveIds = eligiblePupils.map((p) => p.id);
    const negativeIds = exceptionPupils.map((p) => p.id);

    if (
      !window.confirm(
        `Record ${positiveIds.length} positive and ${negativeIds.length} negative observations for ${criterion.name}?`
      )
    ) {
      return;
    }

    if (positiveIds.length) {
      onRecord(positiveIds, criterion.id, true);
    }

    if (negativeIds.length) {
      onRecord(negativeIds, criterion.id, false);
    }

    setExceptions([]);

    notify(
      `Class assessed · ${positiveIds.length} positive · ${negativeIds.length} negative`,
      "positive"
    );
  }

  const visible = pupils.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    if (!matchesSearch) return false;

    const isAbsent = absent.includes(p.id);
    const assessed = todayRecords(p).length > 0;

    if (filter === "absent") return isAbsent;
    if (filter === "assessed") return !isAbsent && assessed;
    if (filter === "remaining") return !isAbsent && !assessed;

    return true;
  });

  const stats = [
    {
      label: "Present",
      value: presentPupils.length,
      color: "#315b99",
    },
    {
      label: "Assessed",
      value: assessedToday,
      color: "#238260",
    },
    {
      label: "Remaining",
      value: remainingToday,
      color: "#a47a28",
    },
    {
      label: "Absent",
      value: absentCount,
      color: "#748398",
    },
  ];

  const filters: {
    id: Filter;
    label: string;
    count: number;
  }[] = [
    { id: "all", label: "All", count: pupils.length },
    {
      id: "remaining",
      label: "Remaining",
      count: remainingToday,
    },
    {
      id: "assessed",
      label: "Assessed",
      count: assessedToday,
    },
    {
      id: "absent",
      label: "Absent",
      count: absentCount,
    },
  ];

  return (
    <div className="qa-new">
      <style>{quickCSS}</style>

      {/* HEADER */}

      <header className="qa-header">
        <div className="qa-heading">
          <div className="qa-logo">✓</div>

          <div>
            <h1>Quick Assessment</h1>
            <p>Daily classroom assessment · {term}</p>
          </div>
        </div>

        <div className="qa-date">
          {new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </div>
      </header>

      {/* LIVE STATISTICS */}

      <div className="qa-stats">
        {stats.map((stat) => (
          <div className="qa-stat" key={stat.label}>
            <strong style={{ color: stat.color }}>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>

      {/* CRITERIA */}

      <section className="qa-panel">
        <button
          type="button"
          className="qa-section-toggle"
          aria-expanded={showCriteria}
          onClick={() => setShowCriteria((old) => !old)}
        >
          <div>
            <h2>Assessment criterion</h2>
            <small>
              {criterion
                ? `${criterion.name} /${criterion.weight}`
                : "No active criteria"}
            </small>
          </div>

          <span>{showCriteria ? "⌃" : "⌄"}</span>
        </button>

        {showCriteria && (
          <div className="qa-criteria">
            {activeCriteria.map((c, index) => {
              const style = criterionStyle(c.name, index);
              const selected = criterion?.id === c.id;

              return (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={selected}
                  className={`qa-criterion ${selected ? "qa-selected" : ""}`}
                  style={{
                    color: style.color,
                    background: style.bg,
                    borderColor: selected ? style.color : "transparent",
                  }}
                  onClick={() => {
                    setCriterionId(c.id);
                    setExceptions([]);
                    notify(`${c.name} selected`);
                  }}
                >
                  <div className="qa-criterion-top">
                    <span className="qa-criterion-icon">{style.icon}</span>

                    <span className="qa-weight">/{c.weight}</span>
                  </div>

                  <strong>{c.name}</strong>

                  {selected && <span className="qa-selected-dot">✓</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* COVERAGE */}

        <div className="qa-progress">
          <div className="qa-progress-heading">
            <span>Today's coverage</span>
            <strong>{coverage}%</strong>
          </div>

          <div
            className="qa-progress-track"
            role="progressbar"
            aria-label="Today's assessment coverage"
            aria-valuenow={coverage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="qa-progress-fill"
              style={{ width: `${coverage}%` }}
            />
          </div>

          <div className="qa-progress-details">
            <span>
              {assessedToday}/{presentPupils.length} pupils
            </span>
            <span>{dailyCount} observations</span>
          </div>
        </div>

        <div className="qa-observations">
          <span className="qa-positive-text">✓ {positiveCount} positive</span>

          <span className="qa-negative-text">✕ {negativeCount} negative</span>
        </div>
      </section>

      {/* ASSESSMENT MODES */}

      <section className="qa-mode-panel">
        <div className="qa-modes">
          {MODES.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={mode === item.id}
              disabled={!criterion && item.id !== "absent"}
              className={`qa-mode qa-${item.id} ${
                mode === item.id ? "qa-mode-active" : ""
              }`}
              onClick={() => {
                setMode(item.id);

                notify(`${item.label} mode selected`);

                if (item.id === "exceptions") {
                  setShowBulk(true);
                }
              }}
            >
              <span className="qa-mode-icon">{item.icon}</span>

              <strong>{item.label}</strong>
            </button>
          ))}
        </div>

        <p className="qa-mode-help">{currentMode.help}</p>
      </section>

      {/* WHOLE-CLASS ASSESSMENT */}

      <section className="qa-panel qa-bulk-panel">
        <button
          type="button"
          className="qa-section-toggle"
          aria-expanded={showBulk}
          onClick={() => setShowBulk((old) => !old)}
        >
          <div>
            <h2>Whole-class assessment</h2>
            <small>
              {eligiblePupils.length} eligible · {exceptionPupils.length}{" "}
              exceptions
            </small>
          </div>

          <span>{showBulk ? "⌃" : "⌄"}</span>
        </button>

        {showBulk && (
          <div className="qa-bulk-content">
            <div className="qa-bulk-actions">
              <button
                type="button"
                className="qa-positive"
                disabled={!criterion || !eligiblePupils.length}
                onClick={() => assessAll(true)}
              >
                <strong>✓ Tick all</strong>
                <small>{eligiblePupils.length} pupils</small>
              </button>

              <button
                type="button"
                className="qa-negative"
                disabled={!criterion || !eligiblePupils.length}
                onClick={() => assessAll(false)}
              >
                <strong>✕ Cross all</strong>
                <small>{eligiblePupils.length} pupils</small>
              </button>

              <button
                type="button"
                className="qa-mixed"
                disabled={!criterion || !presentPupils.length}
                onClick={mixedAssessment}
              >
                <strong>Mixed assessment</strong>
                <small>
                  {eligiblePupils.length} ✓ · {exceptionPupils.length} ✕
                </small>
              </button>
            </div>

            <p className="qa-note">
              Whole-class actions include pupils hidden by search or filters.
              Absent pupils are excluded. Tick all and Cross all also exclude
              exceptions. Mixed assessment records exceptions as negative.
            </p>

            <div className="qa-secondary-actions">
              <button
                type="button"
                disabled={!exceptionPupils.length}
                onClick={() => {
                  setExceptions([]);
                  notify("Exceptions cleared");
                }}
              >
                Clear exceptions
              </button>

              <button
                type="button"
                disabled={!absentCount && !exceptionPupils.length}
                onClick={() => {
                  setAbsent([]);
                  setExceptions([]);
                  notify("Session selections cleared");
                }}
              >
                Reset selections
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PUPIL DIRECTORY */}

      <section className="qa-directory">
        <div className="qa-directory-header">
          <div>
            <h2>Pupils</h2>
            <small>
              Showing {visible.length} of {pupils.length}
            </small>
          </div>

          <button
            type="button"
            className="qa-layout-button"
            aria-pressed={compact}
            onClick={() => setCompact((old) => !old)}
          >
            {compact ? "▦ Cards" : "☰ Compact"}
          </button>
        </div>

        <div className="qa-search">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            aria-label="Search pupils"
            placeholder="Search pupil..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              ✕
            </button>
          )}
        </div>

        <div className="qa-filters">
          {filters.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={filter === item.id}
              className={filter === item.id ? "qa-filter-active" : ""}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>

        <div
          className={`qa-feedback qa-feedback-${feedback}`}
          role="status"
          aria-live="polite"
        >
          <span>
            {feedback === "positive"
              ? "✓"
              : feedback === "negative"
              ? "✕"
              : feedback === "exception"
              ? "⚑"
              : "ⓘ"}
          </span>

          {message}
        </div>

        {/* PUPIL CARDS */}

        <div className={`qa-pupil-grid ${compact ? "qa-compact" : ""}`}>
          {visible.map((pupil) => {
            const records = todayRecords(pupil);

            const yes = records.filter((r) => r.positive).length;

            const no = records.length - yes;

            const isAbsent = absent.includes(pupil.id);

            const isException = exceptions.includes(pupil.id);

            const latest = records[records.length - 1];

            const hasRecords = termRecords(pupil).length > 0;

            const number = pupils.findIndex((p) => p.id === pupil.id) + 1;

            const status = isAbsent
              ? "absent"
              : isException
              ? "exceptions"
              : latest
              ? latest.positive
                ? "positive"
                : "negative"
              : "neutral";

            const statusLabel = isAbsent
              ? "Absent"
              : isException
              ? "Exception"
              : latest
              ? latest.positive
                ? "Positive"
                : "Negative"
              : "Not assessed";

            const tapDisabled =
              (mode !== "absent" && !criterion) ||
              (mode === "undo" && !hasRecords) ||
              (isAbsent && mode !== "absent" && mode !== "undo");

            return (
              <article key={pupil.id} className={`qa-pupil qa-pupil-${status}`}>
                <div className="qa-pupil-top">
                  <span className="qa-number">
                    {String(number).padStart(2, "0")}
                  </span>

                  <span className="qa-status">{statusLabel}</span>

                  <button
                    type="button"
                    className="qa-undo-button"
                    title="Undo latest observation"
                    aria-label={`Undo latest observation for ${pupil.name}`}
                    disabled={!hasRecords || !criterion}
                    onClick={() => undoPupil(pupil)}
                  >
                    ↶
                  </button>
                </div>

                <button
                  type="button"
                  className="qa-pupil-name"
                  disabled={tapDisabled}
                  aria-label={`${currentMode.label}: ${pupil.name}`}
                  onClick={() => assess(pupil)}
                >
                  {pupil.name}
                </button>

                <div className="qa-direct-actions">
                  <button
                    type="button"
                    className="qa-positive"
                    disabled={isAbsent || !criterion}
                    aria-label={`Record positive for ${pupil.name}. ${yes} today.`}
                    onClick={() => recordPupil(pupil, true)}
                  >
                    <span>✓</span>
                    <strong>{yes}</strong>
                  </button>

                  <button
                    type="button"
                    className="qa-negative"
                    disabled={isAbsent || !criterion}
                    aria-label={`Record negative for ${pupil.name}. ${no} today.`}
                    onClick={() => recordPupil(pupil, false)}
                  >
                    <span>✕</span>
                    <strong>{no}</strong>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {!visible.length && (
          <div className="qa-empty">
            <div>◎</div>

            <h3>
              {pupils.length ? "No matching pupils" : "No pupils in this class"}
            </h3>

            <p>
              {pupils.length
                ? "Change the search or selected filter."
                : "Add pupils through My Classes."}
            </p>

            {pupils.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Show all pupils
              </button>
            )}
          </div>
        )}
      </section>

      <footer className="qa-footer">
        Observations use your existing offline storage. Attendance and exception
        selections are temporary and do not deduct marks by themselves.
      </footer>
    </div>
  );
}

const quickCSS = `

.qa-new {
  --navy: #243952;
  --muted: #728198;
  --border: #e0e7ef;
  --blue: #315b99;
  color: var(--navy);
  min-width: 0;
  font-family: inherit;
}

.qa-new * {
  box-sizing: border-box;
}

.qa-new h1,
.qa-new h2,
.qa-new h3,
.qa-new p {
  margin: 0;
}

.qa-new button {
  font-family: inherit;
  font-weight: 650;
  cursor: pointer;
  touch-action: manipulation;
  transition: background .15s, transform .15s;
}

.qa-new button:disabled {
  opacity: .42;
  cursor: not-allowed;
}

.qa-new button:not(:disabled):active {
  transform: scale(.97);
}

.qa-new button:focus-visible,
.qa-new input:focus-visible {
  outline: 3px solid #92b5e7;
  outline-offset: 2px;
}

/* HEADER */

.qa-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.qa-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qa-logo {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 14px;
  background: #e6eefb;
  color: #315b99;
  font-size: 28px;
  font-weight: 800;
}

.qa-heading h1 {
  color: #203653;
  font-size: 25px;
  letter-spacing: -.7px;
}

.qa-heading p {
  font-size: 12px;
  color: var(--muted);
  margin-top: 4px;
}

.qa-date {
  background: white;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 9px 12px;
  color: var(--muted);
  font-size: 12px;
}

/* STATISTICS */

.qa-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-bottom: 13px;
}

.qa-stat {
  background: white;
  border: 1px solid var(--border);
  border-radius: 13px;
  padding: 12px 5px;
  text-align: center;
}

.qa-stat strong {
  display: block;
  font-size: 27px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.qa-stat span {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-top: 5px;
}

/* PANELS */

.qa-panel {
  background: white;
  border: 1px solid var(--border);
  border-radius: 15px;
  padding: 14px;
  margin-bottom: 12px;
}

.qa-new .qa-section-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  background: transparent;
  border: 0;
  text-align: left;
  color: var(--navy);
  padding: 0;
  min-height: 42px;
}

.qa-section-toggle h2 {
  font-size: 15px;
}

.qa-section-toggle small {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: var(--muted);
  font-weight: 500;
}

.qa-section-toggle > span {
  font-size: 24px;
  color: #8796aa;
}

/* CRITERIA */

.qa-criteria {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(105px, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.qa-new .qa-criterion {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: 7px;
  border: 2px solid transparent;
  border-radius: 11px;
  padding: 10px;
  min-height: 76px;
  text-align: left;
}

.qa-criterion-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.qa-criterion-icon {
  font-size: 19px;
}

.qa-weight {
  font-size: 12px;
  font-weight: 800;
}

.qa-criterion strong {
  font-size: 12px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.qa-selected {
  box-shadow: 0 2px 8px #315b9910;
}

.qa-selected-dot {
  position: absolute;
  top: -7px;
  right: -5px;
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #315b99;
  color: white;
  font-size: 11px;
  border: 2px solid white;
}

/* PROGRESS */

.qa-progress {
  margin-top: 15px;
}

.qa-progress-heading,
.qa-progress-details {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--muted);
}

.qa-progress-heading strong {
  font-size: 15px;
  color: #238260;
}

.qa-progress-track {
  height: 8px;
  background: #e8edf3;
  border-radius: 20px;
  overflow: hidden;
  margin: 8px 0;
}

.qa-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4c83bc, #35a980);
  border-radius: 20px;
  transition: width .25s;
}

.qa-progress-details {
  font-size: 11px;
}

.qa-observations {
  display: flex;
  gap: 18px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #edf1f6;
  font-size: 12px;
  font-weight: 700;
}

.qa-positive-text {
  color: #238260;
}

.qa-negative-text {
  color: #b84c63;
}

/* ASSESSMENT MODES */

.qa-mode-panel {
  margin-bottom: 12px;
}

.qa-modes {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.qa-new .qa-mode {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 65px;
  border: 2px solid transparent;
  border-radius: 11px;
  padding: 8px 3px;
}

.qa-mode-icon {
  font-size: 23px;
  line-height: 1;
}

.qa-mode strong {
  font-size: 11px;
  overflow-wrap: anywhere;
}

.qa-new .qa-mode-active {
  border-color: currentColor;
}

.qa-new .qa-positive {
  background: #e1f3e8;
  color: #238260;
}

.qa-new .qa-negative {
  background: #fbe6eb;
  color: #b84c63;
}

.qa-new .qa-absent {
  background: #edf1f5;
  color: #748398;
}

.qa-new .qa-exceptions {
  background: #fff1d8;
  color: #a47a28;
}

.qa-new .qa-undo {
  background: #f0e9fa;
  color: #7951a8;
}

.qa-mode-help {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
  padding: 8px 4px 0;
}

/* WHOLE-CLASS ACTIONS */

.qa-bulk-content {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.qa-bulk-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.qa-bulk-actions button {
  border: 0;
  border-radius: 11px;
  padding: 13px 7px;
  min-height: 64px;
}

.qa-bulk-actions strong {
  display: block;
  font-size: 13px;
}

.qa-bulk-actions small {
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.qa-new .qa-mixed {
  background: #315b99;
  color: white;
}

.qa-note {
  font-size: 11px;
  line-height: 1.7;
  color: var(--muted);
  margin-top: 12px !important;
}

.qa-secondary-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.qa-secondary-actions button,
.qa-layout-button {
  background: #f2f5fa;
  border: 1px solid var(--border);
  border-radius: 9px;
  color: #536b8b;
  padding: 9px 12px;
  font-size: 12px;
  min-height: 40px;
}

/* DIRECTORY */

.qa-directory-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 18px 0 12px;
  gap: 10px;
}

.qa-directory-header h2 {
  font-size: 20px;
}

.qa-directory-header small {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-top: 4px;
}

.qa-search {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  background: white;
  border: 1px solid var(--border);
  border-radius: 11px;
}

.qa-search > span {
  font-size: 24px;
  color: #8194ad;
}

.qa-new .qa-search input {
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 13px 0;
  background: transparent;
  border: 0;
  color: var(--navy);
  font-size: 14px;
}

.qa-search input::-webkit-search-cancel-button {
  display: none;
}

.qa-search button {
  background: transparent;
  border: 0;
  color: var(--muted);
  min-width: 36px;
  min-height: 40px;
}

/* FILTERS */

.qa-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 10px 0;
}

.qa-filters button {
  display: flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: white;
  color: #657a95;
  padding: 8px 10px;
  font-size: 11px;
  min-height: 37px;
}

.qa-filters button span {
  font-size: 10px;
  opacity: .85;
}

.qa-filters .qa-filter-active {
  background: #315b99;
  border-color: #315b99;
  color: white;
}

/* LIVE FEEDBACK */

.qa-feedback {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #eaf0fb;
  color: #426ba3;
  font-size: 12px;
  line-height: 1.5;
  margin-bottom: 12px;
}

.qa-feedback > span {
  font-size: 17px;
  font-weight: 800;
}

.qa-feedback-positive {
  background: #e2f5e9;
  color: #238260;
}

.qa-feedback-negative {
  background: #fce8ed;
  color: #b84c63;
}

.qa-feedback-exception {
  background: #fff1d8;
  color: #a47a28;
}

/* PUPIL CARDS */

.qa-pupil-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 9px;
}

.qa-pupil {
  display: flex;
  flex-direction: column;
  background: white;
  border: 1.5px solid var(--border);
  border-radius: 13px;
  padding: 8px;
  min-width: 0;
}

.qa-pupil-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
}

.qa-number {
  font-size: 10px;
  color: #8c9aaf;
  font-weight: 700;
}

.qa-status {
  flex: 1;
  color: #8493a7;
  font-size: 10px;
  line-height: 1.4;
}

.qa-new .qa-undo-button {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  background: #f0eafa;
  color: #7951a8;
  border: 0;
  border-radius: 9px;
  font-size: 22px;
  padding: 0;
}

.qa-new .qa-pupil-name {
  flex: 1;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--navy);
  padding: 8px 3px;
  font-size: 14px;
  line-height: 1.45;
  min-height: 48px;
  text-align: left;
  overflow-wrap: anywhere;
}

.qa-pupil-positive {
  background: #f1faf5;
  border-color: #b1ddc4;
}

.qa-pupil-positive .qa-status {
  color: #238260;
}

.qa-pupil-negative {
  background: #fff3f5;
  border-color: #edbbc6;
}

.qa-pupil-negative .qa-status {
  color: #b84c63;
}

.qa-pupil-absent {
  background: #edf1f5;
  border-color: #cdd6e1;
}

.qa-pupil-absent .qa-status {
  color: #748398;
}

.qa-pupil-exceptions {
  background: #fff7e8;
  border-color: #e3c681;
}

.qa-pupil-exceptions .qa-status {
  color: #a47a28;
}

/* LARGE TOUCH BUTTONS */

.qa-direct-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-top: 5px;
}

.qa-direct-actions button {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  border: 0;
  border-radius: 9px;
  min-height: 49px;
  padding: 7px 5px;
}

.qa-direct-actions button span {
  font-size: 23px;
  line-height: 1;
}

.qa-direct-actions button strong {
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}

/* COMPACT LIST */

.qa-pupil-grid.qa-compact {
  grid-template-columns: 1fr;
  gap: 6px;
}

.qa-compact .qa-pupil {
  display: grid;
  grid-template-columns: 95px minmax(0, 1fr) 120px;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
}

.qa-compact .qa-pupil-name {
  min-height: 44px;
  font-size: 13px;
}

.qa-compact .qa-direct-actions {
  margin: 0;
}

.qa-compact .qa-direct-actions button {
  min-height: 44px;
  gap: 5px;
}

/* EMPTY STATE */

.qa-empty {
  text-align: center;
  padding: 30px 15px;
  border: 1px dashed #d8e2ef;
  background: white;
  border-radius: 14px;
}

.qa-empty > div {
  font-size: 38px;
  color: #8ba4c4;
  margin-bottom: 10px;
}

.qa-empty h3 {
  font-size: 16px;
}

.qa-empty p {
  font-size: 12px;
  color: var(--muted);
  margin-top: 8px;
}

.qa-empty button {
  margin-top: 15px;
  border: 0;
  background: #e8effb;
  color: #315b99;
  border-radius: 9px;
  padding: 11px 16px;
}

.qa-footer {
  text-align: center;
  font-size: 11px;
  color: var(--muted);
  line-height: 1.7;
  padding: 18px 8px;
}

/* TABLET AND MOBILE */

@media (max-width: 700px) {
  .qa-criteria {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .qa-pupil-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  }

  .qa-heading h1 {
    font-size: 22px;
  }
}

@media (max-width: 480px) {
  .qa-panel {
    padding: 11px;
  }

  .qa-stats {
    gap: 5px;
  }

  .qa-stat {
    padding: 11px 3px;
  }

  .qa-stat strong {
    font-size: 23px;
  }

  .qa-stat span {
    font-size: 10px;
  }

  .qa-criteria {
    gap: 6px;
  }

  .qa-new .qa-criterion {
    padding: 8px;
    min-height: 70px;
  }

  .qa-criterion strong {
    font-size: 11px;
  }

  .qa-modes {
    gap: 4px;
  }

  .qa-mode strong {
    font-size: 9px;
  }

  .qa-bulk-actions {
    grid-template-columns: 1fr 1fr;
  }

  .qa-bulk-actions .qa-mixed {
    grid-column: 1 / -1;
  }

  .qa-pupil-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }

  .qa-pupil-name {
    font-size: 13px !important;
  }

  .qa-status {
    font-size: 9px;
  }

  .qa-compact .qa-pupil {
    grid-template-columns: minmax(0, 1fr) 115px;
    gap: 4px 8px;
  }

  .qa-compact .qa-pupil-top {
    grid-column: 1 / -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .qa-new * {
    transition: none !important;
  }
}

`;
