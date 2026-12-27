import React, { useState, useEffect } from "react";

import { Criterion, DEFAULT_CRITERIA } from "./AssessmentSettings";

// ==========================================
// DATA TYPES
// ==========================================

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
  className: string;
  criteria?: Criterion[];
  onRecord: (ids: string[], criterion: string, positive: boolean) => void;
  onUndo: (id: string, criterion: string) => void;
};

type SelectionMode = "fair" | "random" | "unassessed";

type LastAction = {
  pupilId: string;
  criterionId: string;
  term: string;
  positive: boolean;
};

// ==========================================
// UTILITIES
// ==========================================

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0] || "")
      .join("")
      .toUpperCase() || "?"
  );
}

function avatarTone(id: string) {
  let value = 0;

  for (let i = 0; i < id.length; i++) {
    value = (value * 31 + id.charCodeAt(i)) >>> 0;
  }

  return value % 6;
}

// ==========================================
// PROFESSIONAL ICONS
// ==========================================

function SRIcon({ name, size = 20 }: { name: string; size?: number }) {
  const icons: Record<string, React.ReactNode> = {
    shuffle: (
      <>
        <path d="M3 6h3c4 0 5 12 9 12h6" />
        <path d="m17 14 4 4-4 4" />
        <path d="M3 18h3c2 0 3-3 4-5" />
        <path d="M14 8c1-2 2-2 3-2h4" />
        <path d="m17 2 4 4-4 4" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
        <path d="M16 4a3 3 0 0 1 0 6" />
        <path d="M17 14a5 5 0 0 1 4 5v2" />
      </>
    ),

    person: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-3a8 8 0 0 1 16 0v3" />
      </>
    ),

    personCheck: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-3a7 7 0 0 1 14 0" />
        <path d="m16 14 2 2 4-5" />
      </>
    ),

    absent: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-3a7 7 0 0 1 14 0" />
        <path d="m17 12 5 5m0-5-5 5" />
      </>
    ),

    fair: (
      <>
        <path d="M12 3v17M7 21h10M4 7h16" />
        <path d="m5 7-3 7h6Z" />
        <path d="m19 7-3 7h6Z" />
      </>
    ),

    random: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <circle cx="8" cy="8" r="1" />
        <circle cx="16" cy="8" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="8" cy="16" r="1" />
        <circle cx="16" cy="16" r="1" />
      </>
    ),

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
      </>
    ),

    check: <path d="m5 12 4 4L19 6" />,

    close: <path d="m6 6 12 12M18 6 6 18" />,

    skip: (
      <>
        <path d="m5 5 13 7-13 7Z" />
        <path d="M20 5v14" />
      </>
    ),

    undo: (
      <>
        <path d="M9 4 3 10l6 6" />
        <path d="M3 10h11a6 6 0 0 1 0 12" />
      </>
    ),

    reset: (
      <>
        <path d="M3 4v6h6" />
        <path d="M3 10a9 9 0 1 1 2 8" />
      </>
    ),

    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 14 3 3 5-6" />
      </>
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),

    chevron: <path d="m6 9 6 6 6-6" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="sr-svg"
    >
      {icons[name] || icons.person}
    </svg>
  );
}

// ==========================================
// SELECTION METHODS
// ==========================================

const MODES: {
  id: SelectionMode;
  label: string;
  icon: string;
  color: string;
  description: string;
}[] = [
  {
    id: "fair",
    label: "Fair rotation",
    icon: "fair",
    color: "green",
    description:
      "Prioritises pupils with fewer observations, then those assessed least recently.",
  },
  {
    id: "random",
    label: "Random",
    icon: "random",
    color: "purple",
    description:
      "Randomly selects eligible pupils without repeating them within the same round.",
  },
  {
    id: "unassessed",
    label: "Unassessed only",
    icon: "target",
    color: "gold",
    description:
      "Selects present pupils who have no observations for this criterion and term.",
  },
];

// ==========================================
// SMART ROTATION APPLICATION
// ==========================================

export default function SmartRotation({
  pupils,
  term,
  className,
  criteria = DEFAULT_CRITERIA,
  onRecord,
  onUndo,
}: Props) {
  const activeCriteria = criteria.filter((c) => !c.archived);

  const [criterionId, setCriterionId] = useState("");

  const [mode, setMode] = useState<SelectionMode>("fair");

  const [selectedId, setSelectedId] = useState("");

  const [absent, setAbsent] = useState<string[]>([]);

  const [visited, setVisited] = useState<string[]>([]);

  const [message, setMessage] = useState("");

  const [round, setRound] = useState(1);

  const [lastAction, setLastAction] = useState<LastAction | null>(null);

  const [sessionCount, setSessionCount] = useState(0);

  const [showDirectory, setShowDirectory] = useState(true);

  const [showSession, setShowSession] = useState(false);

  const [search, setSearch] = useState("");

  const criterion =
    activeCriteria.find((c) => c.id === criterionId) || activeCriteria[0];

  const selected = pupils.find((p) => p.id === selectedId);

  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];

  // ========================================
  // RESET TEMPORARY ROTATION STATE
  // ========================================

  useEffect(() => {
    setSelectedId("");
    setVisited([]);
    setRound(1);
    setLastAction(null);
    setMessage("");
  }, [criterion?.id, term, mode]);

  useEffect(() => {
    setAbsent([]);
    setSessionCount(0);
    setSearch("");
  }, [term, className]);

  useEffect(() => {
    const validIds = new Set(pupils.map((p) => p.id));

    setAbsent((old) => {
      const next = old.filter((id) => validIds.has(id));

      return next.length === old.length ? old : next;
    });

    setVisited((old) => {
      const next = old.filter((id) => validIds.has(id));

      return next.length === old.length ? old : next;
    });

    setSelectedId((old) => (old && !validIds.has(old) ? "" : old));

    setLastAction((old) => (old && !validIds.has(old.pupilId) ? null : old));
  }, [pupils]);

  // ========================================
  // ASSESSMENT RECORDS
  // ========================================

  function getRecords(pupil: Pupil) {
    return pupil.records.filter(
      (r) => r.term === term && r.criterion === criterion?.id
    );
  }

  function getCount(pupil: Pupil) {
    return getRecords(pupil).length;
  }

  function getLatestDate(pupil: Pupil) {
    const records = getRecords(pupil);

    if (!records.length) return 0;

    return records.reduce(
      (latest, r) => Math.max(latest, new Date(r.date).getTime() || 0),
      0
    );
  }

  // ========================================
  // LIVE STATISTICS
  // ========================================

  const presentPupils = pupils.filter((p) => !absent.includes(p.id));

  const assessedPupils = pupils.filter((p) => getCount(p) > 0);

  const unassessedPupils = pupils.filter((p) => getCount(p) === 0);

  const coverage = pupils.length
    ? Math.round((assessedPupils.length / pupils.length) * 100)
    : 0;

  const eligiblePupils = presentPupils.filter(
    (p) => mode !== "unassessed" || getCount(p) === 0
  );

  const availablePupils = eligiblePupils.filter((p) => !visited.includes(p.id));

  // Include pupils already visited in the round
  // when displaying unassessed-only progress.

  const roundPool = presentPupils.filter(
    (p) => mode !== "unassessed" || getCount(p) === 0 || visited.includes(p.id)
  );

  const completedThisRound = roundPool.filter((p) =>
    visited.includes(p.id)
  ).length;

  const roundProgress = roundPool.length
    ? Math.round((completedThisRound / roundPool.length) * 100)
    : 0;

  const roundComplete =
    roundPool.length > 0 && availablePupils.length === 0 && !selected;

  // ========================================
  // FAIR PUPIL SELECTION ALGORITHM
  // ========================================

  function chooseNext(excluded: string[] = visited, excludedId: string = "") {
    if (!criterion) {
      setMessage("No active assessment criterion.");
      return;
    }

    let candidates = eligiblePupils.filter((p) => !excluded.includes(p.id));

    if (!candidates.length) {
      setSelectedId("");

      if (!eligiblePupils.length) {
        setMessage(
          mode === "unassessed"
            ? "No unassessed present pupils remaining."
            : "No eligible pupils are available."
        );
      } else {
        setMessage("Rotation round completed.");
      }

      return;
    }

    if (candidates.length > 1 && excludedId) {
      candidates = candidates.filter((p) => p.id !== excludedId);
    }

    let chosen: Pupil;

    if (mode === "random") {
      chosen = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      const minimum = Math.min(...candidates.map(getCount));

      const priority = candidates.filter((p) => getCount(p) === minimum);

      const oldest = Math.min(...priority.map(getLatestDate));

      const finalists = priority.filter((p) => getLatestDate(p) === oldest);

      chosen = finalists[Math.floor(Math.random() * finalists.length)];
    }

    setSelectedId(chosen.id);

    setMessage("");
  }

  // ========================================
  // RECORD ASSESSMENT
  // ========================================

  function recordAssessment(positive: boolean) {
    if (
      !selected ||
      !criterion ||
      absent.includes(selected.id) ||
      visited.includes(selected.id)
    ) {
      return;
    }

    onRecord([selected.id], criterion.id, positive);

    setLastAction({
      pupilId: selected.id,
      criterionId: criterion.id,
      term,
      positive,
    });

    setVisited((old) => Array.from(new Set([...old, selected.id])));

    setSessionCount((old) => old + 1);

    setMessage(
      `${selected.name}: ${
        positive ? "Positive" : "Negative"
      } observation recorded.`
    );

    setSelectedId("");
  }

  // ========================================
  // SKIP PUPIL
  // ========================================

  function skipPupil() {
    if (!selected) return;

    const nextVisited = Array.from(new Set([...visited, selected.id]));

    setVisited(nextVisited);

    chooseNext(nextVisited, selected.id);
  }

  // ========================================
  // ATTENDANCE
  // ========================================

  function markAbsent(id: string) {
    setAbsent((old) => Array.from(new Set([...old, id])));

    if (selectedId === id) {
      setSelectedId("");
    }

    setMessage(
      `${pupils.find((p) => p.id === id)?.name || "Pupil"} marked absent.`
    );
  }

  function markPresent(id: string) {
    setAbsent((old) => old.filter((x) => x !== id));

    setMessage(
      `${pupils.find((p) => p.id === id)?.name || "Pupil"} marked present.`
    );
  }

  // ========================================
  // UNDO LAST ASSESSMENT
  // ========================================

  function undoLast() {
    if (
      !lastAction ||
      lastAction.term !== term ||
      lastAction.criterionId !== criterion?.id
    ) {
      return;
    }

    const pupil = pupils.find((p) => p.id === lastAction.pupilId);

    if (!pupil) return;

    onUndo(lastAction.pupilId, lastAction.criterionId);

    setVisited((old) => old.filter((id) => id !== lastAction.pupilId));

    setSessionCount((old) => Math.max(0, old - 1));

    setSelectedId(absent.includes(pupil.id) ? "" : pupil.id);

    setLastAction(null);

    setMessage(`Latest rotation observation undone for ${pupil.name}.`);
  }

  // ========================================
  // ROTATION SESSION
  // ========================================

  function newRound() {
    setVisited([]);
    setSelectedId("");
    setRound((old) => old + 1);

    setMessage("New rotation round started.");
  }

  function resetSession() {
    const approved = window.confirm(
      "Reset rotation progress and temporary absences? Saved assessment records will not be deleted."
    );

    if (!approved) return;

    setVisited([]);
    setAbsent([]);
    setSelectedId("");
    setSessionCount(0);
    setRound(1);
    setLastAction(null);

    setMessage("Rotation session reset.");
  }

  function selectionReason(pupil: Pupil) {
    if (mode === "random") {
      return "Randomly selected from eligible pupils.";
    }

    const count = getCount(pupil);

    if (!count) {
      return "No previous observations for this criterion in the current term.";
    }

    return `${count} previous observations. Prioritised for fair assessment opportunities.`;
  }

  const visiblePupils = [...pupils]
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => getCount(a) - getCount(b) || a.name.localeCompare(b.name));

  // ========================================
  // APPLICATION INTERFACE
  // ========================================

  return (
    <div className="sr-container">
      <style>{rotationCSS}</style>

      {/* PAGE HEADER */}

      <div className="sr-page-header">
        <div className="sr-header-icon">
          <SRIcon name="shuffle" size={29} />
        </div>

        <div>
          <h1>Smart Pupil Rotation</h1>

          <p>
            {className} · {term}
          </p>
        </div>
      </div>

      {/* COMPACT CLASS STATISTICS */}

      <div className="sr-stats">
        {[
          {
            value: pupils.length,
            label: "Total pupils",
            icon: "users",
            color: "blue",
          },
          {
            value: assessedPupils.length,
            label: "Assessed",
            icon: "personCheck",
            color: "green",
          },
          {
            value: unassessedPupils.length,
            label: "Unassessed",
            icon: "target",
            color: "purple",
          },
          {
            value: absent.length,
            label: "Absent",
            icon: "absent",
            color: "gold",
          },
        ].map((stat) => (
          <div key={stat.label} className="sr-stat">
            <div className={`sr-stat-icon sr-color-${stat.color}`}>
              <SRIcon name={stat.icon} size={21} />
            </div>

            <div>
              <strong>{stat.value}</strong>
              <small>{stat.label}</small>
            </div>
          </div>
        ))}
      </div>

      {/* ASSESSMENT AND SELECTION SETTINGS */}

      <section className="sr-panel sr-configuration">
        <div className="sr-criterion-row">
          <div className="sr-config-icon sr-color-blue">
            <SRIcon name="clipboard" size={23} />
          </div>

          <div className="sr-criterion-input">
            <label htmlFor="sr-criterion">Assessment criterion</label>

            <select
              id="sr-criterion"
              value={criterion?.id || ""}
              onChange={(e) => setCriterionId(e.target.value)}
            >
              {!activeCriteria.length && (
                <option value="">No active criteria</option>
              )}

              {activeCriteria.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} /{c.weight}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h3 className="sr-subheading">Selection method</h3>

        <div className="sr-mode-grid">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                "sr-mode-card " + (mode === item.id ? "sr-mode-active" : "")
              }
              aria-pressed={mode === item.id}
              onClick={() => setMode(item.id)}
            >
              <span className={`sr-mode-icon sr-color-${item.color}`}>
                <SRIcon name={item.icon} size={23} />
              </span>

              <strong>{item.label}</strong>

              {mode === item.id && (
                <span className="sr-mode-check">
                  <SRIcon name="check" size={13} />
                </span>
              )}
            </button>
          ))}
        </div>

        <p className="sr-note">{activeMode.description}</p>
      </section>

      {/* LIVE ASSESSMENT FEEDBACK */}

      {message && (
        <div className="sr-message" role="status">
          <SRIcon name="info" size={18} />

          <span>{message}</span>

          <button
            className="sr-dismiss"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <SRIcon name="close" size={15} />
          </button>
        </div>
      )}

      {/* ==================================
          LIVE PUPIL SELECTION CARD
      =================================== */}

      <section className="sr-selection">
        <div className="sr-selection-top">
          <div className="sr-round-label">Round {round}</div>

          <div className="sr-current-mode">
            <SRIcon name={activeMode.icon} size={16} />

            {activeMode.label}
          </div>
        </div>

        {selected ? (
          <div className="sr-selected-content" key={selected.id}>
            <div className="sr-avatar-halo">
              <div
                className={`sr-avatar-large sr-tone-${avatarTone(selected.id)}`}
              >
                {initials(selected.name)}
              </div>

              <div className="sr-selected-badge">
                <SRIcon name="personCheck" size={20} />
              </div>
            </div>

            <div className="sr-selected-tag">Selected pupil</div>

            <h2>{selected.name}</h2>

            <p className="sr-selected-criterion">
              {criterion?.name}
              {" · "}
              {getCount(selected)} observations
            </p>

            <div className="sr-reason">
              <SRIcon name="info" size={17} />

              <span>{selectionReason(selected)}</span>
            </div>

            <div className="sr-assessment-buttons">
              <button
                className="sr-positive"
                disabled={
                  absent.includes(selected.id) ||
                  visited.includes(selected.id) ||
                  !criterion
                }
                onClick={() => recordAssessment(true)}
              >
                <SRIcon name="check" size={25} />
                Positive
              </button>

              <button
                className="sr-negative"
                disabled={
                  absent.includes(selected.id) ||
                  visited.includes(selected.id) ||
                  !criterion
                }
                onClick={() => recordAssessment(false)}
              >
                <SRIcon name="close" size={25} />
                Negative
              </button>
            </div>

            <div className="sr-selected-actions">
              <button onClick={skipPupil}>
                <SRIcon name="skip" size={17} />
                Skip pupil
              </button>

              <button onClick={() => markAbsent(selected.id)}>
                <SRIcon name="absent" size={17} />
                Mark absent
              </button>
            </div>
          </div>
        ) : (
          <div className="sr-ready-content">
            <div
              className={
                "sr-ready-illustration " +
                (roundComplete ? "sr-round-complete" : "")
              }
              aria-hidden="true"
            >
              <div className="sr-orbit sr-orbit-one" />
              <div className="sr-orbit sr-orbit-two" />

              <span className="sr-orbit-dot sr-dot-one" />

              <span className="sr-orbit-dot sr-dot-two" />

              <span className="sr-orbit-dot sr-dot-three" />

              <div className="sr-ready-icon">
                <SRIcon
                  name={roundComplete ? "personCheck" : "shuffle"}
                  size={45}
                />
              </div>
            </div>

            <h2>
              {roundComplete
                ? "Round completed"
                : !presentPupils.length
                ? "No present pupils"
                : mode === "unassessed" && !eligiblePupils.length
                ? "All present pupils assessed"
                : "Ready for the next pupil?"}
            </h2>

            <p>
              {roundComplete
                ? "All currently eligible pupils have been visited this round."
                : `${availablePupils.length} pupils available for selection`}
            </p>

            {roundComplete && eligiblePupils.length > 0 ? (
              <button className="sr-primary sr-next" onClick={newRound}>
                <SRIcon name="reset" size={22} />
                Start a new round
              </button>
            ) : (
              <button
                className="sr-primary sr-next"
                disabled={!criterion || !availablePupils.length}
                onClick={() => chooseNext()}
              >
                <SRIcon name="shuffle" size={23} />
                Select next pupil
              </button>
            )}
          </div>
        )}

        <div className="sr-selection-footer">
          <button
            className="sr-quiet-button"
            disabled={!lastAction}
            onClick={undoLast}
          >
            <SRIcon name="undo" size={17} />
            Undo last assessment
          </button>

          {!(roundComplete && eligiblePupils.length > 0) && (
            <button className="sr-quiet-button" onClick={newRound}>
              <SRIcon name="reset" size={17} />
              New round
            </button>
          )}
        </div>
      </section>

      {/* ==================================
          ASSESSMENT COVERAGE
      =================================== */}

      <section className="sr-panel sr-progress-panel">
        <div className="sr-progress-main">
          <div
            className="sr-coverage-ring"
            role="img"
            aria-label={`${coverage}% assessment coverage`}
            style={{
              background: `conic-gradient(
                #328c70 ${coverage * 3.6}deg,
                #e5ecef 0deg
              )`,
            }}
          >
            <div>
              <strong>{coverage}%</strong>
              <small>Coverage</small>
            </div>
          </div>

          <div className="sr-progress-details">
            <h2>Assessment coverage</h2>

            <p className="sr-note">
              {assessedPupils.length} of {pupils.length} pupils assessed for{" "}
              {criterion?.name || "the selected criterion"}.
            </p>

            <div className="sr-progress-label">
              <span>Current rotation round</span>

              <strong>
                {completedThisRound}/{roundPool.length}
              </strong>
            </div>

            <div
              className="sr-progress-track"
              role="progressbar"
              aria-label="Rotation round progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={roundProgress}
            >
              <div
                style={{
                  width: `${roundProgress}%`,
                }}
              />
            </div>

            <small>
              {sessionCount} observations recorded through rotation this
              session.
            </small>
          </div>
        </div>
      </section>

      {/* ==================================
          VISUAL PUPIL DIRECTORY
      =================================== */}

      <section className="sr-panel">
        <div className="sr-section-heading">
          <div className="sr-directory-heading">
            <div className="sr-directory-icon">
              <SRIcon name="grid" size={22} />
            </div>

            <h2>Pupil directory</h2>
          </div>

          <button
            className="sr-directory-toggle"
            aria-expanded={showDirectory}
            onClick={() => setShowDirectory(!showDirectory)}
          >
            {showDirectory ? "Hide" : "Show"}

            <span
              style={{
                transform: showDirectory ? "rotate(180deg)" : "rotate(0deg)",
              }}
            >
              <SRIcon name="chevron" size={15} />
            </span>
          </button>
        </div>

        {showDirectory && (
          <>
            <div className="sr-search">
              <SRIcon name="search" size={18} />

              <input
                aria-label="Search pupils"
                placeholder="Search pupil..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button aria-label="Clear search" onClick={() => setSearch("")}>
                  <SRIcon name="close" size={15} />
                </button>
              )}
            </div>

            {/* STATUS LEGEND */}

            <div className="sr-legend">
              <span>
                <i className="sr-legend-neutral" />
                Available
              </span>

              <span>
                <i className="sr-legend-selected" />
                Selected
              </span>

              <span>
                <i className="sr-legend-visited" />
                Visited
              </span>

              <span>
                <i className="sr-legend-absent" />
                Absent
              </span>

              {mode === "unassessed" && (
                <span>
                  <i className="sr-legend-assessed" />
                  Already assessed
                </span>
              )}
            </div>

            {/* PUPIL CARDS */}

            <div className="sr-pupil-grid">
              {visiblePupils.map((p) => {
                const isAbsent = absent.includes(p.id);

                const isSelected = selectedId === p.id;

                const isVisited = visited.includes(p.id);

                const count = getCount(p);

                const isExcluded =
                  mode === "unassessed" && count > 0 && !isVisited;

                const state = isAbsent
                  ? "sr-pupil-absent"
                  : isSelected
                  ? "sr-pupil-selected"
                  : isVisited
                  ? "sr-pupil-visited"
                  : isExcluded
                  ? "sr-pupil-excluded"
                  : "";

                const status = isAbsent
                  ? "Absent"
                  : isSelected
                  ? "Selected"
                  : isVisited
                  ? "Visited"
                  : isExcluded
                  ? "Assessed"
                  : "Available";

                return (
                  <article key={p.id} className={`sr-pupil-card ${state}`}>
                    <div className="sr-pupil-card-top">
                      <span
                        className={
                          "sr-observation-count " + (!count ? "sr-zero" : "")
                        }
                        title={`${count} observations for the selected criterion`}
                      >
                        {count}
                      </span>

                      {isSelected && (
                        <span className="sr-pupil-check">
                          <SRIcon name="target" size={13} />
                        </span>
                      )}

                      {isVisited && !isSelected && !isAbsent && (
                        <span className="sr-pupil-check">
                          <SRIcon name="check" size={13} />
                        </span>
                      )}
                    </div>

                    <div
                      className={`sr-pupil-avatar sr-tone-${avatarTone(p.id)}`}
                    >
                      {initials(p.name)}
                    </div>

                    <strong className="sr-pupil-name" title={p.name}>
                      {p.name}
                    </strong>

                    <small className="sr-pupil-status">{status}</small>

                    <button
                      className="sr-attendance-button"
                      aria-label={`Mark ${p.name} ${
                        isAbsent ? "present" : "absent"
                      }`}
                      onClick={() =>
                        isAbsent ? markPresent(p.id) : markAbsent(p.id)
                      }
                    >
                      <SRIcon name={isAbsent ? "check" : "absent"} size={13} />

                      {isAbsent ? "Mark present" : "Mark absent"}
                    </button>
                  </article>
                );
              })}
            </div>

            {!visiblePupils.length && (
              <div className="sr-empty">
                <div className="sr-empty-icon">
                  <SRIcon name="search" size={32} />
                </div>

                <strong>No matching pupils</strong>
              </div>
            )}
          </>
        )}
      </section>

      {/* COMPACT SESSION MANAGEMENT */}

      <section className="sr-panel sr-session-panel">
        <button
          className="sr-session-toggle"
          aria-expanded={showSession}
          onClick={() => setShowSession(!showSession)}
        >
          <span>
            <SRIcon name="reset" size={18} />
            Session management
          </span>

          <span
            style={{
              transform: showSession ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <SRIcon name="chevron" size={17} />
          </span>
        </button>

        {showSession && (
          <div className="sr-session-content">
            <div className="sr-session-buttons">
              <button
                disabled={!absent.length}
                onClick={() => {
                  setAbsent([]);

                  setMessage("All pupils marked present.");
                }}
              >
                <SRIcon name="personCheck" size={17} />
                Reset absences
              </button>

              <button className="sr-reset-session" onClick={resetSession}>
                <SRIcon name="reset" size={17} />
                Reset rotation session
              </button>
            </div>

            <p className="sr-note">
              Resetting the session does not delete saved assessment
              observations.
            </p>
          </div>
        )}
      </section>

      <p className="sr-footer-note">
        Rotation progress and absences are temporary. Skipping pupils or marking
        them absent does not reduce their assessment marks.
      </p>
    </div>
  );
}

// ==========================================
// PREMIUM SMART ROTATION DESIGN
// ==========================================

const rotationCSS = `

.sr-container {
  color:#203b61;
  min-width:0;
}

.sr-container * {
  box-sizing:border-box;
}

.sr-svg {
  display:inline-block;
  flex-shrink:0;
  vertical-align:middle;
}

/* COLOUR COLLECTION */

.sr-color-blue,
.sr-tone-0 {
  background:#e8efff;
  color:#426bb4;
}

.sr-color-green,
.sr-tone-1 {
  background:#e0f5e9;
  color:#287c58;
}

.sr-color-purple,
.sr-tone-2 {
  background:#eee7fc;
  color:#8054b6;
}

.sr-color-gold,
.sr-tone-3 {
  background:#fff1d8;
  color:#a67728;
}

.sr-tone-4 {
  background:#dceff3;
  color:#287b91;
}

.sr-tone-5 {
  background:#fbe4ec;
  color:#b75e76;
}

/* HEADER */

.sr-page-header {
  display:flex;
  align-items:center;
  gap:14px;
  margin:0 0 20px;
}

.sr-header-icon {
  display:grid;
  place-items:center;
  width:58px;
  height:58px;
  flex-shrink:0;
  border-radius:17px;
  background:#ddf4f3;
  color:#278b87;
}

.sr-page-header h1 {
  color:#203b61;
  font-size:26px;
  letter-spacing:-.7px;
  font-weight:750;
  margin:0 0 5px;
}

.sr-page-header p {
  color:#718096;
  font-size:12px;
  margin:0;
}

/* BUTTONS */

.sr-container button {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  background:#edf2fa;
  color:#31568a;
  border:1px solid #dce5f1;
  border-radius:11px;
  padding:11px 15px;
  font-size:12px;
  font-weight:650;
  cursor:pointer;
  transition:
    background .2s,
    transform .2s,
    box-shadow .2s;
}

.sr-container button:disabled {
  opacity:.4;
  cursor:not-allowed;
}

.sr-container .sr-primary {
  color:white;
  background:linear-gradient(
    135deg,#31568a,#527fc4
  );
  border-color:#416eac;
  box-shadow:0 5px 14px #31568a18;
}

.sr-container .sr-positive {
  color:#287c58;
  background:#e1f4e8;
  border-color:#cce8d7;
}

.sr-container .sr-negative {
  color:#b74a50;
  background:#fce8eb;
  border-color:#f0d1d7;
}

/* STATISTIC CARDS */

.sr-stats {
  display:grid;
  grid-template-columns:
    repeat(4,minmax(0,1fr));
  gap:10px;
  margin-bottom:19px;
}

.sr-stat {
  display:flex;
  align-items:center;
  gap:9px;
  min-width:0;
  padding:14px 11px;
  background:white;
  border:1px solid #e0e7f0;
  border-radius:14px;
  box-shadow:0 3px 12px #203b6105;
}

.sr-stat-icon {
  width:38px;
  height:38px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  border-radius:11px;
}

.sr-stat strong {
  display:block;
  font-size:22px;
  font-weight:750;
  color:#203b61;
  margin-bottom:4px;
}

.sr-stat small {
  color:#718096;
  font-size:10px;
  display:block;
}

/* GENERAL PANELS */

.sr-panel {
  background:white;
  border:1px solid #e0e7f0;
  border-radius:18px;
  padding:20px;
  margin-bottom:18px;
  box-shadow:0 4px 17px #203b6107;
}

.sr-panel h2 {
  font-size:18px;
  color:#203b61;
  margin:0 0 10px;
}

.sr-note {
  color:#718096;
  font-size:12px;
  line-height:1.65;
  margin:11px 0 0;
}

/* CRITERION SELECTION */

.sr-criterion-row {
  display:flex;
  align-items:center;
  gap:12px;
}

.sr-config-icon {
  width:48px;
  height:48px;
  display:grid;
  place-items:center;
  flex-shrink:0;
  border-radius:14px;
}

.sr-criterion-input {
  flex:1;
  min-width:0;
}

.sr-criterion-input label {
  display:block;
  font-size:11px;
  font-weight:700;
  color:#718096;
  margin-bottom:6px;
}

.sr-container select {
  width:100%;
  background:#f7f9fc;
  color:#203b61;
  border:1px solid #dce5ef;
  border-radius:10px;
  padding:11px;
  font-size:13px;
  font-weight:650;
}

.sr-subheading {
  font-size:13px;
  color:#203b61;
  margin:19px 0 11px;
}

/* ROTATION METHODS */

.sr-mode-grid {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:10px;
}

.sr-container .sr-mode-card {
  position:relative;

  display:flex;
  flex-direction:column;
  align-items:center;
  gap:9px;

  min-width:0;
  padding:14px 7px;

  background:#f9fbfe;
  border:1px solid #e1e7ef;
  border-radius:13px;

  color:#52647d;
  text-align:center;
}

.sr-mode-icon {
  width:43px;
  height:43px;
  display:grid;
  place-items:center;
  border-radius:13px;
}

.sr-mode-card strong {
  font-size:12px;
  line-height:1.4;
}

.sr-container .sr-mode-active {
  background:#edf4ff;
  border:2px solid #7296ce;
  color:#31568a;
  padding:13px 6px;
}

.sr-mode-check {
  position:absolute;
  top:6px;
  right:6px;
  display:grid;
  place-items:center;
  width:19px;
  height:19px;
  border-radius:50%;
  background:#527fc4;
  color:white;
}

/* LIVE FEEDBACK */

.sr-message {
  display:flex;
  align-items:center;
  gap:9px;
  border:1px solid #d9e6f6;
  background:#edf4ff;
  color:#31568a;
  padding:12px 14px;
  border-radius:11px;
  font-size:12px;
  line-height:1.5;
  margin-bottom:17px;
}

.sr-message > span {
  flex:1;
}

.sr-container .sr-dismiss {
  border:0;
  background:transparent;
  padding:4px;
}

/* ========================================
   HERO PUPIL SELECTION CARD
   ======================================== */

.sr-selection {
  position:relative;

  background:
    radial-gradient(
      ellipse at 50% 20%,
      #e2f3e9 0%,
      #f2f9f5 38%,
      #ffffff 75%
    );

  border:1px solid #d5e7de;
  border-radius:23px;
  padding:20px;

  text-align:center;
  margin-bottom:20px;
  overflow:hidden;

  box-shadow:0 7px 26px #203b6109;
}

.sr-selection-top {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  flex-wrap:wrap;
}

.sr-round-label {
  display:inline-flex;
  align-items:center;
  padding:7px 11px;
  background:#ffffffd9;
  border:1px solid #dbe8e1;
  border-radius:8px;
  color:#527967;
  font-size:11px;
  font-weight:750;
}

.sr-current-mode {
  display:flex;
  align-items:center;
  gap:6px;
  color:#287c58;
  font-size:11px;
  font-weight:700;
}

.sr-ready-content,
.sr-selected-content {
  position:relative;
  max-width:570px;
  margin:0 auto;
  padding:13px 0 10px;
}

.sr-selected-content {
  animation:srReveal .32s ease-out;
}

@keyframes srReveal {
  from {
    opacity:0;
    transform:translateY(9px) scale(.97);
  }

  to {
    opacity:1;
    transform:translateY(0) scale(1);
  }
}

/* ANIMATED READY ILLUSTRATION */

.sr-ready-illustration {
  position:relative;
  width:155px;
  height:155px;
  display:grid;
  place-items:center;
  margin:2px auto 12px;
}

.sr-orbit {
  position:absolute;
  border:1px dashed #8ebba3;
  border-radius:50%;
}

.sr-orbit-one {
  width:120px;
  height:120px;
  animation:srOrbit 18s linear infinite;
}

.sr-orbit-two {
  width:150px;
  height:150px;
  opacity:.45;
}

.sr-ready-icon {
  width:89px;
  height:89px;
  position:relative;
  display:grid;
  place-items:center;
  border-radius:27px;
  background:linear-gradient(
    145deg,#ffffff,#e5f2e9
  );
  color:#328c70;
  border:1px solid #d3e8db;
  box-shadow:0 7px 18px #287c5815;
}

.sr-orbit-dot {
  position:absolute;
  width:10px;
  height:10px;
  border-radius:50%;
  background:#80b69a;
  box-shadow:0 0 0 4px #80b69a1e;
}

.sr-dot-one {
  top:18px;
  left:26px;
}

.sr-dot-two {
  bottom:21px;
  right:24px;
  background:#9aaed7;
}

.sr-dot-three {
  top:48px;
  right:1px;
  width:7px;
  height:7px;
  background:#d9bd7b;
}

@keyframes srOrbit {
  from {transform:rotate(0deg);}
  to {transform:rotate(360deg);}
}

.sr-round-complete .sr-ready-icon {
  color:#287c58;
  background:#dff3e7;
}

/* SELECTED AVATAR */

.sr-avatar-halo {
  position:relative;
  width:135px;
  height:135px;

  display:grid;
  place-items:center;

  margin:8px auto 15px;

  background:#e5f4eb;
  border:1px solid #cee7d8;
  border-radius:50%;

  box-shadow:0 0 0 8px #e5f4eb60;
}

.sr-avatar-large {
  width:108px;
  height:108px;

  display:grid;
  place-items:center;

  border:5px solid white;
  border-radius:34px;

  font-size:37px;
  font-weight:750;

  box-shadow:0 5px 15px #203b6110;
}

.sr-selected-badge {
  position:absolute;
  right:0;
  bottom:1px;

  width:40px;
  height:40px;
  display:grid;
  place-items:center;

  color:white;
  background:#328c70;

  border:3px solid white;
  border-radius:50%;

  box-shadow:0 3px 9px #287c5825;
}

.sr-selected-tag {
  display:inline-block;
  color:#328c70;
  font-size:10px;
  font-weight:750;
  letter-spacing:1.2px;
  text-transform:uppercase;
  margin:8px 0;
}

.sr-selection h2 {
  color:#203b61;
  font-size:26px;
  letter-spacing:-.5px;
  font-weight:750;
  overflow-wrap:anywhere;
  margin:3px 0 10px;
}

.sr-ready-content p,
.sr-selected-criterion {
  color:#718096;
  font-size:13px;
  line-height:1.6;
}

.sr-reason {
  display:flex;
  align-items:flex-start;
  gap:9px;

  background:#ffffffac;
  border:1px solid #dce9e1;
  color:#527967;
  border-radius:11px;

  padding:12px;
  font-size:12px;
  text-align:left;
  line-height:1.6;

  margin:17px 0;
}

.sr-assessment-buttons {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:12px;
  margin:20px 0 11px;
}

.sr-container .sr-assessment-buttons button {
  padding:18px 10px;
  min-height:57px;
  gap:9px;
  font-size:15px;
  font-weight:750;
  border-radius:13px;
}

.sr-selected-actions {
  display:flex;
  justify-content:center;
  gap:9px;
  flex-wrap:wrap;
}

.sr-container .sr-next {
  display:flex;
  width:100%;
  min-height:56px;
  margin:21px 0 8px;
  border-radius:14px;
  padding:15px;
  font-size:16px;
  font-weight:700;
}

.sr-selection-footer {
  display:flex;
  justify-content:center;
  align-items:center;
  flex-wrap:wrap;
  gap:10px;
  border-top:1px solid #e1eae5;
  margin-top:17px;
  padding-top:15px;
}

.sr-container .sr-quiet-button {
  background:transparent;
  border:0;
  color:#61778d;
  padding:9px 7px;
  font-size:12px;
}

/* ========================================
   ASSESSMENT COVERAGE
   ======================================== */

.sr-progress-main {
  display:flex;
  align-items:center;
  gap:23px;
}

.sr-coverage-ring {
  width:120px;
  height:120px;
  flex-shrink:0;

  padding:10px;
  border-radius:50%;

  display:grid;
  place-items:center;
}

.sr-coverage-ring > div {
  display:flex;
  flex-direction:column;
  justify-content:center;
  align-items:center;

  width:100%;
  height:100%;
  border-radius:50%;
  background:white;
}

.sr-coverage-ring strong {
  color:#287c58;
  font-size:27px;
  font-weight:750;
}

.sr-coverage-ring small {
  margin-top:4px;
  font-size:10px;
  color:#718096;
}

.sr-progress-details {
  flex:1;
  min-width:0;
}

.sr-progress-details h2 {
  margin:0 0 6px;
}

.sr-progress-details small {
  color:#718096;
  font-size:11px;
  line-height:1.6;
}

.sr-progress-label {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  color:#52647c;
  font-size:11px;
  margin-top:16px;
}

.sr-progress-track {
  height:9px;
  background:#e7edf6;
  border-radius:20px;
  overflow:hidden;
  margin:9px 0 10px;
}

.sr-progress-track > div {
  height:100%;
  border-radius:20px;

  background:linear-gradient(
    90deg,#527fc4,#328c70
  );

  transition:width .3s;
}

/* ========================================
   VISUAL PUPIL DIRECTORY
   ======================================== */

.sr-section-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-bottom:16px;
}

.sr-directory-heading {
  display:flex;
  align-items:center;
  gap:10px;
}

.sr-directory-heading h2 {
  margin:0;
  font-size:17px;
}

.sr-directory-icon {
  width:40px;
  height:40px;
  flex-shrink:0;
  background:#e8efff;
  color:#416ac3;
  display:grid;
  place-items:center;
  border-radius:12px;
}

.sr-container .sr-directory-toggle {
  padding:8px 10px;
  font-size:11px;
}

.sr-directory-toggle span {
  display:inline-flex;
  transition:transform .2s ease;
}

/* SEARCH */

.sr-search {
  display:flex;
  align-items:center;
  gap:8px;
  padding:0 12px;
  border:1px solid #dce5ef;
  background:#f7f9fc;
  border-radius:11px;
  color:#8495aa;
  margin-bottom:15px;
}

.sr-container .sr-search input {
  flex:1;
  width:100%;
  min-width:0;
  border:0;
  background:transparent;
  padding:12px 0;
  font-size:13px;
  color:#203b61;
}

.sr-container .sr-search input:focus {
  outline:none;
}

.sr-search:focus-within {
  border-color:#7296ce;
  box-shadow:0 0 0 2px #7296ce22;
}

.sr-container .sr-search button {
  border:0;
  background:transparent;
  padding:4px;
}

/* DIRECTORY STATUS LEGEND */

.sr-legend {
  display:flex;
  align-items:center;
  gap:9px 13px;
  flex-wrap:wrap;
  margin-bottom:16px;
}

.sr-legend span {
  display:flex;
  align-items:center;
  gap:5px;
  color:#718096;
  font-size:10px;
}

.sr-legend i {
  display:block;
  width:10px;
  height:10px;
  border-radius:3px;
}

.sr-legend-neutral {
  background:#edf2f8;
  border:1px solid #c7d4e5;
}

.sr-legend-selected {
  background:#52a77d;
}

.sr-legend-visited {
  background:#b7dbc8;
}

.sr-legend-absent {
  background:#b9c2cf;
}

.sr-legend-assessed {
  background:#c8b7e5;
}

/* PUPIL CARD GRID */

.sr-pupil-grid {
  display:grid;
  grid-template-columns:
    repeat(auto-fill,minmax(128px,1fr));
  gap:11px;
}

.sr-pupil-card {
  position:relative;
  min-width:0;

  display:flex;
  flex-direction:column;
  align-items:center;

  gap:7px;
  padding:10px 9px;

  border:1px solid #e2e8f0;
  background:#f9fbfe;

  border-radius:14px;
  text-align:center;

  transition:
    background .2s,
    border-color .2s,
    transform .2s;
}

.sr-pupil-card-top {
  display:flex;
  justify-content:space-between;
  align-items:center;
  width:100%;
  min-height:21px;
}

.sr-observation-count {
  display:grid;
  place-items:center;
  min-width:23px;
  min-height:21px;
  padding:3px 6px;

  background:#e3ebfa;
  color:#416eac;

  border-radius:6px;
  font-size:10px;
  font-weight:750;
}

.sr-observation-count.sr-zero {
  color:#a67728;
  background:#fff0d5;
}

.sr-pupil-check {
  display:grid;
  place-items:center;
  width:20px;
  height:20px;
  border-radius:50%;
  background:#328c70;
  color:white;
}

.sr-pupil-avatar {
  width:43px;
  height:43px;
  border-radius:13px;
  display:grid;
  place-items:center;
  font-size:14px;
  font-weight:750;
}

.sr-pupil-name {
  display:grid;
  place-items:center;

  width:100%;
  min-height:30px;
  color:#203b61;

  font-size:12px;
  line-height:1.4;
  overflow-wrap:anywhere;
}

.sr-pupil-status {
  font-size:10px;
  color:#718096;
  margin-bottom:2px;
}

.sr-pupil-card.sr-pupil-selected {
  background:#e3f5eb;
  border:2px solid #328c70;
  padding:9px 8px;
  box-shadow:0 4px 12px #328c7018;
}

.sr-pupil-selected .sr-pupil-status {
  color:#287c58;
  font-weight:750;
}

.sr-pupil-card.sr-pupil-visited {
  background:#f0f8f3;
  border-color:#c7e2d2;
}

.sr-pupil-visited .sr-pupil-status {
  color:#328c70;
}

.sr-pupil-card.sr-pupil-excluded {
  background:#f4f0fa;
  border-color:#ded3ef;
}

.sr-pupil-card.sr-pupil-absent {
  background:#edf0f5;
  border-color:#d6dce5;
}

.sr-pupil-absent .sr-pupil-avatar {
  background:#dce1e8;
  color:#7c8899;
}

.sr-container .sr-attendance-button {
  width:100%;
  margin-top:auto;
  min-height:32px;
  padding:7px 4px;
  border-radius:8px;
  background:#edf2f8;
  color:#687d99;
  border:0;
  font-size:10px;
  gap:4px;
}

.sr-pupil-absent .sr-attendance-button {
  background:#dff1e6;
  color:#287c58;
}

.sr-empty {
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:10px;
  padding:27px 10px;
  color:#718096;
  font-size:13px;
}

.sr-empty-icon {
  width:64px;
  height:64px;
  background:#edf2f9;
  color:#8299b4;
  display:grid;
  place-items:center;
  border-radius:20px;
}

/* SESSION MANAGEMENT */

.sr-session-panel {
  padding:15px 18px;
}

.sr-container .sr-session-toggle {
  display:flex;
  justify-content:space-between;
  width:100%;
  padding:7px 0;
  background:transparent;
  border:0;
  font-size:13px;
}

.sr-session-toggle > span {
  display:flex;
  align-items:center;
  gap:9px;
}

.sr-session-content {
  border-top:1px solid #edf0f5;
  margin-top:12px;
  padding-top:15px;
}

.sr-session-buttons {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:9px;
}

.sr-container .sr-reset-session {
  background:#fff0e8;
  border-color:#f2dbca;
  color:#a56b40;
}

.sr-footer-note {
  max-width:720px;
  margin:18px auto;
  text-align:center;
  color:#718096;
  font-size:11px;
  line-height:1.75;
}

/* TABLET RESPONSIVENESS */

@media(max-width:1200px) {

  .sr-stats {
    grid-template-columns:
      repeat(2,minmax(0,1fr));
  }
}

/* MOBILE RESPONSIVENESS */

@media(max-width:600px) {

  .sr-page-header {
    gap:10px;
  }

  .sr-header-icon {
    width:46px;
    height:46px;
    border-radius:13px;
  }

  .sr-header-icon svg {
    width:24px;
    height:24px;
  }

  .sr-page-header h1 {
    font-size:22px;
  }

  .sr-stat {
    padding:11px 9px;
    gap:8px;
  }

  .sr-stat-icon {
    width:33px;
    height:33px;
    border-radius:9px;
  }

  .sr-stat-icon svg {
    width:18px;
    height:18px;
  }

  .sr-stat strong {
    font-size:20px;
  }

  .sr-panel {
    padding:15px;
    border-radius:15px;
  }

  .sr-mode-grid {
    gap:7px;
  }

  .sr-container .sr-mode-card {
    gap:8px;
    padding:12px 5px;
  }

  .sr-container .sr-mode-active {
    padding:11px 4px;
  }

  .sr-mode-icon {
    width:36px;
    height:36px;
    border-radius:10px;
  }

  .sr-mode-icon svg {
    width:19px;
    height:19px;
  }

  .sr-mode-card strong {
    font-size:10px;
  }

  .sr-mode-check {
    width:16px;
    height:16px;
    top:4px;
    right:4px;
  }

  .sr-selection {
    padding:16px;
    border-radius:19px;
  }

  .sr-selection h2 {
    font-size:23px;
  }

  .sr-ready-illustration {
    transform:scale(.87);
    margin-bottom:4px;
  }

  .sr-avatar-halo {
    width:116px;
    height:116px;
  }

  .sr-avatar-large {
    width:92px;
    height:92px;
    font-size:32px;
    border-radius:28px;
  }

  .sr-assessment-buttons {
    gap:8px;
  }

  .sr-container .sr-assessment-buttons button {
    padding:16px 8px;
    font-size:14px;
  }

  .sr-progress-main {
    gap:14px;
  }

  .sr-coverage-ring {
    width:91px;
    height:91px;
    padding:8px;
  }

  .sr-coverage-ring strong {
    font-size:21px;
  }

  .sr-coverage-ring small {
    font-size:9px;
  }

  .sr-progress-details h2 {
    font-size:15px;
  }

  .sr-progress-details .sr-note {
    font-size:11px;
  }

  .sr-pupil-grid {
    grid-template-columns:
      repeat(auto-fill,minmax(105px,1fr));
    gap:8px;
  }

  .sr-pupil-card {
    padding:8px 6px;
  }

  .sr-pupil-card.sr-pupil-selected {
    padding:7px 5px;
  }

  .sr-pupil-avatar {
    width:38px;
    height:38px;
    font-size:12px;
  }

  .sr-pupil-name {
    font-size:11px;
  }

  .sr-container .sr-attendance-button {
    font-size:9px;
  }
}

@media(max-width:380px) {

  .sr-progress-main {
    align-items:flex-start;
    gap:11px;
  }

  .sr-coverage-ring {
    width:76px;
    height:76px;
    padding:7px;
  }

  .sr-coverage-ring strong {
    font-size:18px;
  }

  .sr-pupil-grid {
    grid-template-columns:
      repeat(2,minmax(0,1fr));
  }
}

/* ACCESSIBILITY */

@media(prefers-reduced-motion:reduce) {

  .sr-selected-content,
  .sr-orbit-one {
    animation:none!important;
  }

  .sr-container button,
  .sr-pupil-card,
  .sr-progress-track > div {
    transition:none!important;
  }
}

`;
