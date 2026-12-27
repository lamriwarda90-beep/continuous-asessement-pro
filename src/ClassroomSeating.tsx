import { writeLocalItem } from "./localData";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";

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
  classId: string;
  className: string;
  pupils: Pupil[];
  term: string;
  criteria?: Criterion[];
  onRecord: (ids: string[], criterion: string, positive: boolean) => void;
  onUndo: (id: string, criterion: string) => void;
};

type Layout = {
  rows: number;
  columns: number;
  seatsPerDesk: number;
  seats: Record<string, string>;
};

// ==========================================
// SEATING STORAGE
// ==========================================

function defaultLayout(): Layout {
  return {
    rows: 6,
    columns: 3,
    seatsPerDesk: 2,
    seats: {},
  };
}

function loadLayout(classId: string): { layout: Layout; blocked: boolean } {
  try {
    const raw = localStorage.getItem(`assessment-pro-seating-${classId}`);
    if (raw === null) return { layout: defaultLayout(), blocked: false };
    const data = JSON.parse(raw);
    if (
      !data ||
      !Number.isInteger(data.rows) ||
      data.rows < 1 ||
      data.rows > 12 ||
      !Number.isInteger(data.columns) ||
      data.columns < 1 ||
      data.columns > 5 ||
      ![1, 2].includes(data.seatsPerDesk) ||
      !data.seats ||
      typeof data.seats !== "object" ||
      Array.isArray(data.seats) ||
      !Object.values(data.seats).every((id) => typeof id === "string")
    ) {
      throw new Error("Invalid seating data");
    }
    return { layout: data, blocked: false };
  } catch {
    return { layout: defaultLayout(), blocked: true };
  }
}

function seatKeys(layout: Layout): string[] {
  const keys: string[] = [];

  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.columns; c++) {
      for (let s = 0; s < layout.seatsPerDesk; s++) {
        keys.push(`${r}-${c}-${s}`);
      }
    }
  }

  return keys;
}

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
// PROFESSIONAL LINE ICONS
// ==========================================

function SPIcon({ name, size = 20 }: { name: string; size?: number }) {
  const icons: Record<string, React.ReactNode> = {
    classroom: (
      <>
        <rect x="3" y="3" width="18" height="7" rx="1" />
        <circle cx="7" cy="16" r="2" />
        <circle cx="17" cy="16" r="2" />
        <path d="M3 22v-1a4 4 0 0 1 8 0v1" />
        <path d="M13 22v-1a4 4 0 0 1 8 0v1" />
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

    absent: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-3a7 7 0 0 1 14 0" />
        <path d="m17 12 5 5m0-5-5 5" />
      </>
    ),

    check: <path d="m5 12 4 4L19 6" />,

    close: <path d="m6 6 12 12M18 6 6 18" />,

    edit: (
      <>
        <path d="m15 4 5 5" />
        <path d="M4 20h5L21 8l-5-5L4 15Z" />
      </>
    ),

    plus: <path d="M12 5v14M5 12h14" />,

    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 14 3 3 5-6" />
      </>
    ),

    layers: (
      <>
        <path d="m12 3 10 6-10 6L2 9Z" />
        <path d="m2 15 10 6 10-6" />
      </>
    ),

    undo: (
      <>
        <path d="M9 4 3 10l6 6" />
        <path d="M3 10h11a6 6 0 0 1 0 12" />
      </>
    ),

    sort: (
      <>
        <path d="M4 5h16M4 12h11M4 19h6" />
        <path d="m17 15 3 4 3-4" />
      </>
    ),

    trash: (
      <>
        <path d="M3 6h18M8 6V3h8v3" />
        <path d="M5 6l1 15h12l1-15" />
        <path d="M10 10v7M14 10v7" />
      </>
    ),

    reset: (
      <>
        <path d="M3 4v6h6" />
        <path d="M3 10a9 9 0 1 1 2 8" />
      </>
    ),

    desk: (
      <>
        <rect x="3" y="5" width="18" height="9" rx="2" />
        <path d="M5 14v7M19 14v7" />
        <path d="M8 9h8" />
      </>
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),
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
      className="sp-svg"
      aria-hidden="true"
    >
      {icons[name] || icons.classroom}
    </svg>
  );
}

// ==========================================
// CLASSROOM COMPONENT
// ==========================================

function Classroom({
  classId,
  className,
  pupils,
  term,
  criteria = DEFAULT_CRITERIA,
  onRecord,
  onUndo,
}: Props) {
  const activeCriteria = criteria.filter((c) => !c.archived);

  const [initialLayout] = useState(() => loadLayout(classId));
  const [layout, setLayout] = useState<Layout>(initialLayout.layout);
  const lastQueued = useRef(JSON.stringify(initialLayout.layout));
  const revision = useRef(0);
  const [retry, setRetry] = useState(0);
  const lastRetry = useRef(0);

  const [selectedCriterion, setSelectedCriterion] = useState("");

  const [editing, setEditing] = useState(false);

  const [absent, setAbsent] = useState<string[]>([]);

  const [message, setMessage] = useState("");

  const [storageError, setStorageError] = useState(false);

  const criterion =
    activeCriteria.find((c) => c.id === selectedCriterion) || activeCriteria[0];

  const keys = seatKeys(layout);

  const pupilMap = new Map(pupils.map((p) => [p.id, p] as [string, Pupil]));

  const assignedIds = new Set(
    keys.map((key) => layout.seats[key]).filter((id) => pupilMap.has(id))
  );

  const unassigned = pupils.filter((p) => !assignedIds.has(p.id));

  const presentSeated = Array.from(assignedIds).filter(
    (id) => !absent.includes(id)
  );

  // ========================================
  // SAVE SEATING ARRANGEMENTS
  // ========================================

  useLayoutEffect(() => {
    if (initialLayout.blocked) return;
    const raw = JSON.stringify(layout);
    if (raw === lastQueued.current && retry === lastRetry.current) return;
    lastQueued.current = raw;
    lastRetry.current = retry;
    const current = ++revision.current;
    void (async () => {
      try {
        await writeLocalItem(`assessment-pro-seating-${classId}`, raw);
        if (current === revision.current) setStorageError(false);
      } catch {
        if (current === revision.current) setStorageError(true);
      }
    })();
  }, [layout, classId, initialLayout.blocked, retry]);

  useEffect(() => {
    setAbsent([]);
    setMessage("");
  }, [term]);

  // Remove invalid seat assignments.

  useEffect(() => {
    if (initialLayout.blocked) return;
    const validIds = new Set(pupils.map((p) => p.id));

    setLayout((old) => {
      const seats: Record<string, string> = {};

      const seen = new Set<string>();

      seatKeys(old).forEach((key) => {
        const id = old.seats[key];

        if (validIds.has(id) && !seen.has(id)) {
          seats[key] = id;
          seen.add(id);
        }
      });

      if (JSON.stringify(seats) === JSON.stringify(old.seats)) {
        return old;
      }

      return {
        ...old,
        seats,
      };
    });

    setAbsent((old) => {
      const next = old.filter((id) => validIds.has(id));

      return next.length === old.length ? old : next;
    });
  }, [pupils, initialLayout.blocked]);

  // ========================================
  // CLASSROOM CONFIGURATION
  // ========================================

  function changeLayout(
    field: "rows" | "columns" | "seatsPerDesk",
    value: number
  ) {
    const next = {
      ...layout,
      [field]: value,
    };

    const allowed = new Set(seatKeys(next));

    const removed = Object.keys(layout.seats).filter(
      (key) => !allowed.has(key) && pupilMap.has(layout.seats[key])
    );

    if (
      removed.length &&
      !window.confirm(
        `${removed.length} pupils will become unassigned. Their assessment records will remain unchanged. Continue?`
      )
    ) {
      return;
    }

    const seats: Record<string, string> = {};

    allowed.forEach((key) => {
      if (layout.seats[key]) {
        seats[key] = layout.seats[key];
      }
    });

    setLayout({
      ...next,
      seats,
    });
  }

  // ========================================
  // ASSIGN OR SWAP PUPILS
  // ========================================

  function assignPupil(seat: string, pupilId: string) {
    setLayout((old) => {
      const seats = { ...old.seats };

      const previousSeat = pupilId
        ? Object.keys(seats).find((key) => seats[key] === pupilId)
        : undefined;

      const previousPupil = seats[seat];

      if (previousSeat) {
        delete seats[previousSeat];
      }

      delete seats[seat];

      if (pupilId) {
        seats[seat] = pupilId;
      }

      if (
        previousSeat &&
        previousSeat !== seat &&
        previousPupil &&
        previousPupil !== pupilId
      ) {
        seats[previousSeat] = previousPupil;
      }

      return {
        ...old,
        seats,
      };
    });
  }

  // ========================================
  // AUTOMATIC SEATING
  // ========================================

  function autoArrange() {
    if (
      assignedIds.size &&
      !window.confirm("Replace the current seating arrangement?")
    ) {
      return;
    }

    const sorted = [...pupils].sort((a, b) => a.name.localeCompare(b.name));

    const seats: Record<string, string> = {};

    keys.forEach((key, i) => {
      if (sorted[i]) {
        seats[key] = sorted[i].id;
      }
    });

    setLayout((old) => ({
      ...old,
      seats,
    }));

    setMessage(
      `${Math.min(keys.length, pupils.length)} pupils seated. ${Math.max(
        0,
        pupils.length - keys.length
      )} unassigned.`
    );
  }

  function clearSeating() {
    if (
      !window.confirm(
        "Clear all seat assignments? Assessment records will not be deleted."
      )
    ) {
      return;
    }

    setLayout((old) => ({
      ...old,
      seats: {},
    }));

    setMessage("Seating arrangement cleared.");
  }

  // ========================================
  // ATTENDANCE
  // ========================================

  function toggleAbsent(id: string) {
    const wasAbsent = absent.includes(id);

    setAbsent((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );

    setMessage(
      `${pupilMap.get(id)?.name || "Pupil"} marked ${
        wasAbsent ? "present" : "absent"
      }.`
    );
  }

  // ========================================
  // ASSESSMENT FUNCTIONS
  // ========================================

  function assess(id: string, positive: boolean) {
    if (!criterion || absent.includes(id)) {
      return;
    }

    onRecord([id], criterion.id, positive);

    setMessage(
      `${pupilMap.get(id)?.name}: ${criterion.name} ${positive ? "✓" : "✕"}`
    );
  }

  function assessAll(positive: boolean) {
    if (!criterion) return;

    const ids = Array.from(assignedIds).filter((id) => !absent.includes(id));

    if (!ids.length) {
      setMessage("No seated, present pupils.");
      return;
    }

    const approved = window.confirm(
      `Record ${positive ? "positive" : "negative"} ${criterion.name} for ${
        ids.length
      } seated, present pupils?`
    );

    if (!approved) return;

    onRecord(ids, criterion.id, positive);

    setMessage(`${ids.length} observations recorded.`);
  }

  function todayRecords(pupil: Pupil) {
    const today = new Date().toDateString();

    return pupil.records.filter(
      (r) =>
        r.criterion === criterion?.id &&
        r.term === term &&
        new Date(r.date).toDateString() === today
    );
  }

  const dailyTotal = pupils.reduce((sum, p) => sum + todayRecords(p).length, 0);

  const assessedToday = pupils.filter((p) => todayRecords(p).length > 0).length;

  // ========================================
  // INDIVIDUAL PUPIL SEAT
  // ========================================

  function renderSeat(key: string) {
    const pupil = pupilMap.get(layout.seats[key]);

    const seatLetter = key.split("-")[2] === "0" ? "A" : "B";

    const isAbsent = !!pupil && absent.includes(pupil.id);

    const records = pupil ? todayRecords(pupil) : [];

    const positive = records.filter((r) => r.positive).length;

    const negative = records.length - positive;

    const hasRecords = pupil?.records.some(
      (r) => r.criterion === criterion?.id && r.term === term
    );

    let state = "sp-state-neutral";

    if (!pupil) {
      state = "sp-empty";
    } else if (isAbsent) {
      state = "sp-absent";
    } else if (positive && negative) {
      state = "sp-state-mixed";
    } else if (positive) {
      state = "sp-state-positive";
    } else if (negative) {
      state = "sp-state-negative";
    }

    return (
      <div key={key} className={`sp-seat ${state}`}>
        {editing ? (
          <>
            <div className="sp-seat-label">Seat {seatLetter}</div>

            {pupil ? (
              <div className={`sp-avatar sp-tone-${avatarTone(pupil.id)}`}>
                {initials(pupil.name)}
              </div>
            ) : (
              <div className="sp-empty-avatar">
                <SPIcon name="plus" size={21} />
              </div>
            )}

            <select
              aria-label={`Assign pupil to seat ${key}`}
              value={pupil?.id || ""}
              onChange={(e) => assignPupil(key, e.target.value)}
            >
              <option value="">Empty seat</option>

              {pupils.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {assignedIds.has(p.id) && p.id !== pupil?.id
                    ? " (Seated)"
                    : ""}
                </option>
              ))}
            </select>
          </>
        ) : pupil ? (
          <>
            <div className="sp-seat-top">
              <div className={`sp-avatar sp-tone-${avatarTone(pupil.id)}`}>
                {initials(pupil.name)}
              </div>
            </div>

            <strong className="sp-name" title={pupil.name}>
              {pupil.name}
            </strong>

            {isAbsent ? (
              <div className="sp-absence">
                <SPIcon name="absent" size={15} />
                Absent
              </div>
            ) : (
              <div className="sp-assessment">
                <button
                  type="button"
                  className="sp-positive"
                  aria-label={`Positive observation for ${pupil.name}`}
                  disabled={!criterion}
                  onClick={() => assess(pupil.id, true)}
                >
                  <SPIcon name="check" size={17} />
                  <span>{positive}</span>
                </button>

                <button
                  type="button"
                  className="sp-negative"
                  aria-label={`Negative observation for ${pupil.name}`}
                  disabled={!criterion}
                  onClick={() => assess(pupil.id, false)}
                >
                  <SPIcon name="close" size={17} />
                  <span>{negative}</span>
                </button>
              </div>
            )}

            <div className="sp-seat-actions">
              <button
                type="button"
                className="sp-attendance-button"
                aria-label={`Mark ${pupil.name} ${
                  isAbsent ? "present" : "absent"
                }`}
                onClick={() => toggleAbsent(pupil.id)}
              >
                <SPIcon name={isAbsent ? "check" : "absent"} size={13} />

                {isAbsent ? "Present" : "Absent"}
              </button>

              <button
                type="button"
                className="sp-undo-button"
                disabled={!hasRecords || !criterion || isAbsent}
                title="Undo latest observation for this criterion and term"
                aria-label={`Undo observation for ${pupil.name}`}
                onClick={() => {
                  if (!criterion) return;

                  onUndo(pupil.id, criterion.id);

                  setMessage(`Latest observation undone for ${pupil.name}.`);
                }}
              >
                <SPIcon name="undo" size={15} />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="sp-assign-seat"
            aria-label={`Assign pupil to seat ${key}`}
            onClick={() => setEditing(true)}
          >
            <span className="sp-empty-avatar">
              <SPIcon name="plus" size={23} />
            </span>

            <span>Empty seat</span>
          </button>
        )}
      </div>
    );
  }

  // ========================================
  // CLASSROOM INTERFACE
  // ========================================

  if (initialLayout.blocked) {
    return (
      <div className="sp-container">
        <style>{seatingCSS}</style>
        <section className="sp-control-panel">
          <h2>Seating data unavailable</h2>
          <p role="alert">
            The saved classroom layout could not be read. Editing is disabled to
            protect existing records.
          </p>
          <p>
            Check storage and security settings before reopening this classroom.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="sp-container">
      <style>{seatingCSS}</style>

      {/* CLASSROOM PAGE HEADER */}

      <div className="sp-page-header">
        <div className="sp-page-title">
          <div className="sp-header-icon">
            <SPIcon name="classroom" size={29} />
          </div>

          <div>
            <h1>Classroom Seating Plan</h1>

            <p>
              {className} · {term}
            </p>
          </div>
        </div>

        <button
          type="button"
          className={editing ? "sp-primary" : "sp-edit-button"}
          aria-pressed={editing}
          onClick={() => setEditing(!editing)}
        >
          <SPIcon name={editing ? "check" : "edit"} size={18} />

          {editing ? "Done editing" : "Edit seating"}
        </button>
      </div>

      {/* COMPACT CLASSROOM SUMMARY */}

      <div className="sp-stats">
        <div className="sp-stat sp-stat-blue">
          <div className="sp-stat-icon">
            <SPIcon name="users" size={21} />
          </div>

          <div>
            <strong>
              {assignedIds.size}/{pupils.length}
            </strong>

            <small>Seated pupils</small>
          </div>
        </div>

        <div className="sp-stat sp-stat-gold">
          <div className="sp-stat-icon">
            <SPIcon name="absent" size={21} />
          </div>

          <div>
            <strong>{absent.length}</strong>

            <small>Absent</small>
          </div>
        </div>

        <div className="sp-stat sp-stat-green">
          <div className="sp-stat-icon">
            <SPIcon name="clipboard" size={21} />
          </div>

          <div>
            <strong>{assessedToday}</strong>

            <small>Assessed today</small>
          </div>
        </div>

        <div className="sp-stat sp-stat-purple">
          <div className="sp-stat-icon">
            <SPIcon name="layers" size={21} />
          </div>

          <div>
            <strong>{dailyTotal}</strong>

            <small>Observations today</small>
          </div>
        </div>
      </div>

      {storageError && (
        <div className="warning" role="alert">
          Seating arrangement could not be saved. Do not close this page before
          retrying.
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry save
          </button>
        </div>
      )}

      {/* CONTEXTUAL CLASSROOM CONTROLS */}

      <section className="sp-control-panel">
        {editing ? (
          <>
            <div className="sp-control-heading">
              <h3>Classroom configuration</h3>

              <span className="sp-capacity">{keys.length} seats</span>
            </div>

            <div className="sp-layout-controls">
              <label>
                Rows
                <select
                  value={layout.rows}
                  onChange={(e) => changeLayout("rows", Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Desk columns
                <select
                  value={layout.columns}
                  onChange={(e) =>
                    changeLayout("columns", Number(e.target.value))
                  }
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Pupils per desk
                <select
                  value={layout.seatsPerDesk}
                  onChange={(e) =>
                    changeLayout("seatsPerDesk", Number(e.target.value))
                  }
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </label>
            </div>

            <div className="sp-toolbar">
              <button
                type="button"
                className="sp-primary"
                disabled={!pupils.length}
                onClick={autoArrange}
              >
                <SPIcon name="sort" size={18} />
                Auto-arrange A–Z
              </button>

              <button
                type="button"
                className="sp-clear-button"
                disabled={!assignedIds.size}
                onClick={clearSeating}
              >
                <SPIcon name="trash" size={17} />
                Clear seating
              </button>
            </div>

            <p className="sp-note">
              Assign pupils using the seat menus. Selecting an already seated
              pupil moves or swaps their position.
            </p>
          </>
        ) : (
          <>
            <div className="sp-assessment-header">
              <div className="sp-criterion-icon">
                <SPIcon name="clipboard" size={23} />
              </div>

              <div className="sp-criterion-select">
                <label htmlFor="sp-criterion">Assessment criterion</label>

                <select
                  id="sp-criterion"
                  value={criterion?.id || ""}
                  onChange={(e) => setSelectedCriterion(e.target.value)}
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

            <div className="sp-bulk-heading">
              <strong>Class assessment</strong>

              <small>{presentSeated.length} seated and present</small>
            </div>

            <div className="sp-toolbar">
              <button
                type="button"
                className="sp-positive"
                disabled={!criterion || !presentSeated.length}
                onClick={() => assessAll(true)}
              >
                <SPIcon name="check" size={19} />
                All positive
              </button>

              <button
                type="button"
                className="sp-negative"
                disabled={!criterion || !presentSeated.length}
                onClick={() => assessAll(false)}
              >
                <SPIcon name="close" size={19} />
                All negative
              </button>

              <button
                type="button"
                disabled={!absent.length}
                onClick={() => {
                  setAbsent([]);
                  setMessage("Absences reset.");
                }}
              >
                <SPIcon name="reset" size={17} />
                Reset absences
              </button>
            </div>
          </>
        )}
      </section>

      {/* LIVE FEEDBACK */}

      {message && (
        <div className="sp-message" role="status">
          <SPIcon name="info" size={17} />

          <span>{message}</span>

          <button
            type="button"
            className="sp-dismiss"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <SPIcon name="close" size={15} />
          </button>
        </div>
      )}

      {/* CLASSROOM LEGEND */}

      <div className="sp-room-heading">
        <h2>Classroom layout</h2>

        <small>
          {layout.rows} rows · {layout.columns} columns
        </small>
      </div>

      {!editing && (
        <div className="sp-legend">
          <span>
            <i className="sp-dot-neutral" />
            Not assessed today
          </span>

          <span>
            <i className="sp-dot-green" />
            Positive only
          </span>

          <span>
            <i className="sp-dot-red" />
            Negative only
          </span>

          <span>
            <i className="sp-dot-mixed" />
            Mixed
          </span>

          <span>
            <i className="sp-dot-grey" />
            Absent
          </span>
        </div>
      )}

      {/* ==================================
          ILLUSTRATED CLASSROOM
      =================================== */}

      <section
        className="sp-classroom"
        aria-label="Interactive classroom seating plan"
      >
        <div
          className="sp-room-scroll"
          tabIndex={0}
          role="region"
          aria-label="Scrollable classroom layout"
        >
          <div
            className="sp-room-interior"
            style={{
              minWidth: Math.max(
                300,
                layout.columns * (layout.seatsPerDesk === 2 ? 206 : 125) +
                  (layout.columns - 1) * 20
              ),
            }}
          >
            {/* FRONT OF THE CLASSROOM */}

            <div className="sp-front-wall">
              <div className="sp-wall-clock">
                <span className="sp-clock-hour" />
                <span className="sp-clock-minute" />
                <span className="sp-clock-centre" />
              </div>

              <div className="sp-board">
                <span>WHITEBOARD</span>

                <div className="sp-board-tray">
                  <i />
                  <i />
                  <i />
                </div>
              </div>

              <div className="sp-wall-plant" aria-hidden="true">
                <div className="sp-plant-leaves">
                  <i />
                  <i />
                  <i />
                </div>

                <div className="sp-plant-pot" />
              </div>
            </div>

            {/* TEACHER'S DESK */}

            <div className="sp-teacher-area">
              <div className="sp-teacher-chair" />

              <div className="sp-teacher-desk">
                <div className="sp-desk-books">
                  <i />
                  <i />
                </div>

                <span>
                  <SPIcon name="desk" size={17} />
                  Teacher's desk
                </span>

                <div className="sp-desk-paper">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>

            {/* PUPILS' DESKS */}

            <div
              className="sp-grid"
              style={{
                gridTemplateColumns: `repeat(${layout.columns},minmax(0,1fr))`,
              }}
            >
              {Array.from(
                {
                  length: layout.rows * layout.columns,
                },
                (_, i) => {
                  const r = Math.floor(i / layout.columns);

                  const c = i % layout.columns;

                  return (
                    <div className="sp-desk" key={`${r}-${c}`}>
                      <div className="sp-desk-header">
                        <SPIcon name="desk" size={14} />

                        <span>Desk {i + 1}</span>
                      </div>

                      <div
                        className="sp-desk-seats"
                        style={{
                          gridTemplateColumns: `repeat(${layout.seatsPerDesk},minmax(0,1fr))`,
                        }}
                      >
                        {Array.from(
                          {
                            length: layout.seatsPerDesk,
                          },
                          (_, s) => renderSeat(`${r}-${c}-${s}`)
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </section>

      {/* UNASSIGNED PUPILS */}

      {unassigned.length > 0 && (
        <section className="sp-unassigned">
          <div className="sp-unassigned-header">
            <div className="sp-unassigned-icon">
              <SPIcon name="users" size={21} />
            </div>

            <div>
              <h3>Unassigned pupils ({unassigned.length})</h3>

              <p>Use Edit seating to assign these pupils.</p>
            </div>
          </div>

          <div className="sp-unassigned-list">
            {unassigned.map((p) => (
              <div className="sp-unassigned-pupil" key={p.id}>
                <span className={`sp-small-avatar sp-tone-${avatarTone(p.id)}`}>
                  {initials(p.name)}
                </span>

                <span>{p.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ASSESSMENT EXPLANATION */}

      <p className="sp-footer-note">
        Seat counters and colours reflect today's observations for the selected
        criterion. Undo removes the latest observation for that criterion and
        term. Absences are temporary and do not affect assessment marks.
      </p>
    </div>
  );
}

// ==========================================
// KEEP CLASS-SPECIFIC SEATING
// ==========================================

export default function SeatingPlan(props: Props) {
  return <Classroom key={props.classId} {...props} />;
}

// ==========================================
// PREMIUM CLASSROOM DESIGN
// ==========================================

const seatingCSS = `

.sp-container {
  color:#203b61;
  min-width:0;
}

.sp-container * {
  box-sizing:border-box;
}

.sp-svg {
  display:inline-block;
  vertical-align:middle;
  flex-shrink:0;
}

/* PAGE HEADER */

.sp-page-header {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:14px;
  flex-wrap:wrap;
  margin-bottom:19px;
}

.sp-page-title {
  display:flex;
  align-items:center;
  gap:13px;
}

.sp-header-icon {
  width:58px;
  height:58px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  background:#fff0dc;
  color:#b58245;
  border-radius:17px;
}

.sp-page-title h1 {
  color:#203b61;
  font-size:25px;
  font-weight:750;
  letter-spacing:-.6px;
  margin:0 0 5px;
}

.sp-page-title p {
  color:#718096;
  font-size:12px;
  margin:0;
}

/* PROFESSIONAL BUTTONS */

.sp-container button {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  background:#edf2fa;
  color:#31568a;
  border:1px solid #dce4f0;
  border-radius:10px;
  padding:11px 14px;
  font-size:12px;
  font-weight:650;
  cursor:pointer;
  transition:
    background .2s,
    transform .2s,
    box-shadow .2s;
}

.sp-container button:disabled {
  opacity:.4;
  cursor:not-allowed;
}

.sp-container .sp-primary {
  background:linear-gradient(
    135deg,#31568a,#527fc4
  );
  border-color:#416eac;
  color:white;
}

.sp-container .sp-edit-button {
  background:white;
  color:#31568a;
  border-color:#dce5f1;
  box-shadow:0 3px 10px #203b6108;
}

.sp-container .sp-positive {
  background:#e1f4e8;
  color:#287c58;
  border-color:#cce7d7;
}

.sp-container .sp-negative {
  background:#fce8eb;
  color:#b74a50;
  border-color:#f2d4da;
}

.sp-container .sp-clear-button {
  background:#fff0ec;
  color:#b74a50;
  border-color:#f0d7d4;
}

/* SUMMARY CARDS */

.sp-stats {
  display:grid;
  grid-template-columns:
    repeat(4,minmax(0,1fr));
  gap:10px;
  margin-bottom:18px;
}

.sp-stat {
  display:flex;
  align-items:center;
  gap:9px;
  min-width:0;
  padding:14px 12px;
  border:1px solid #e0e7f0;
  border-radius:14px;
  background:white;
  box-shadow:0 3px 12px #203b6105;
}

.sp-stat-icon {
  width:39px;
  height:39px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  border-radius:11px;
  background:var(--sp-stat-soft);
  color:var(--sp-stat-color);
}

.sp-stat-blue {
  --sp-stat-soft:#e8efff;
  --sp-stat-color:#416ac3;
}

.sp-stat-gold {
  --sp-stat-soft:#fff0d6;
  --sp-stat-color:#a67728;
}

.sp-stat-green {
  --sp-stat-soft:#e1f4e8;
  --sp-stat-color:#287c58;
}

.sp-stat-purple {
  --sp-stat-soft:#eee7fc;
  --sp-stat-color:#8054c0;
}

.sp-stat strong {
  display:block;
  font-size:21px;
  font-weight:750;
  color:var(--sp-stat-color);
  margin-bottom:4px;
  font-variant-numeric:tabular-nums;
}

.sp-stat small {
  display:block;
  font-size:10px;
  color:#718096;
  line-height:1.4;
}

/* CONTROL PANEL */

.sp-control-panel {
  background:white;
  border:1px solid #e0e7f0;
  border-radius:17px;
  padding:18px;
  margin-bottom:17px;
  box-shadow:0 4px 16px #203b6107;
}

.sp-control-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  margin-bottom:14px;
}

.sp-control-heading h3 {
  font-size:16px;
  color:#203b61;
  margin:0;
}

.sp-capacity {
  font-size:11px;
  font-weight:700;
  color:#31568a;
  background:#e8effb;
  padding:7px 10px;
  border-radius:8px;
}

.sp-layout-controls {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:12px;
  margin:14px 0;
}

.sp-container label {
  font-size:11px;
  font-weight:700;
  color:#718096;
}

.sp-container select {
  width:100%;
  min-width:0;
  padding:10px;
  background:#f8fafd;
  color:#203b61;
  border:1px solid #dce5f0;
  border-radius:9px;
  font-size:13px;
}

.sp-layout-controls select {
  display:block;
  margin-top:7px;
}

.sp-toolbar {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:9px;
  margin:13px 0 0;
}

.sp-note {
  font-size:11px;
  color:#718096;
  line-height:1.7;
  margin:12px 0 0;
}

/* ASSESSMENT CRITERION SELECTOR */

.sp-assessment-header {
  display:flex;
  align-items:center;
  gap:12px;
}

.sp-criterion-icon {
  width:48px;
  height:48px;
  border-radius:14px;
  background:#e0f5e9;
  color:#27865d;
  display:grid;
  place-items:center;
  flex-shrink:0;
}

.sp-criterion-select {
  flex:1;
  min-width:0;
}

.sp-criterion-select label {
  display:block;
  margin-bottom:6px;
}

.sp-criterion-select select {
  font-weight:650;
  background:#f7f9fc;
}

.sp-bulk-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-top:17px;
  padding-top:15px;
  border-top:1px solid #edf0f5;
}

.sp-bulk-heading strong {
  font-size:12px;
  color:#203b61;
}

.sp-bulk-heading small {
  font-size:10px;
  color:#718096;
}

/* LIVE MESSAGE */

.sp-message {
  display:flex;
  align-items:center;
  gap:9px;
  background:#edf4ff;
  border:1px solid #dce6f7;
  color:#31568a;
  border-radius:11px;
  padding:11px 13px;
  margin:12px 0;
  font-size:12px;
  line-height:1.5;
}

.sp-message > span {
  flex:1;
}

.sp-container .sp-dismiss {
  background:transparent;
  border:0;
  padding:4px;
  color:#31568a;
}

/* CLASSROOM HEADING AND LEGEND */

.sp-room-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin:23px 0 13px;
}

.sp-room-heading h2 {
  font-size:19px;
  color:#203b61;
  margin:0;
}

.sp-room-heading small {
  font-size:11px;
  color:#718096;
}

.sp-legend {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:10px 15px;
  margin-bottom:15px;
}

.sp-legend span {
  display:flex;
  align-items:center;
  gap:6px;
  font-size:10px;
  color:#64748b;
}

.sp-legend i {
  display:block;
  width:10px;
  height:10px;
  border-radius:3px;
}

.sp-dot-neutral {
  background:white;
  border:1px solid #b5c4d6;
}

.sp-dot-green {
  background:#80c6a0;
}

.sp-dot-red {
  background:#dfa2aa;
}

.sp-dot-mixed {
  background:#b4a0d8;
}

.sp-dot-grey {
  background:#a8b2bf;
}

/* ========================================
   ILLUSTRATED CLASSROOM IN TOP VIEW
   ======================================== */

.sp-classroom {
  position:relative;
  border:1px solid #d8d5ce;
  border-radius:20px;
  background:#f4f0e8;
  overflow:hidden;
  box-shadow:
    0 7px 22px #203b6108,
    inset 0 0 20px #b6a18e0a;
}

.sp-room-scroll {
  width:100%;
  overflow-x:auto;
  padding:17px;
  scrollbar-width:thin;
  scrollbar-color:#b9aa97 #eee7dd;
}

.sp-room-interior {
  padding:16px 6px 18px;
  border-radius:13px;

  background:
    repeating-linear-gradient(
      0deg,
      #bfae9810 0px,
      #bfae9810 1px,
      transparent 1px,
      transparent 45px
    ),
    repeating-linear-gradient(
      90deg,
      #bfae980c 0px,
      #bfae980c 1px,
      transparent 1px,
      transparent 90px
    ),
    #f5f1ea;
}

/* FRONT OF CLASSROOM */

.sp-front-wall {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:22px;
  padding:5px 15px 0;
}

.sp-board {
  flex:1;
  max-width:640px;
  min-height:66px;

  position:relative;

  display:flex;
  align-items:center;
  justify-content:center;

  background:linear-gradient(
    140deg,#ffffff,#f1f7f9
  );

  color:#49617f;
  border:5px solid #94a5b3;
  border-bottom:8px solid #8192a0;
  border-radius:7px;

  box-shadow:
    0 5px 8px #4b596222,
    inset 0 1px 5px #203b610c;

  font-size:12px;
  font-weight:700;
  letter-spacing:3px;
}

.sp-board-tray {
  position:absolute;
  bottom:-5px;
  right:14px;
  display:flex;
  gap:5px;
  z-index:1;
}

.sp-board-tray i {
  display:block;
  width:22px;
  height:4px;
  border-radius:2px;
  background:#466fac;
}

.sp-board-tray i:nth-child(2) {
  background:#bd626b;
}

.sp-board-tray i:nth-child(3) {
  background:#54616e;
}

/* WALL CLOCK */

.sp-wall-clock {
  position:relative;
  width:37px;
  height:37px;
  flex-shrink:0;
  border:3px solid #68798b;
  border-radius:50%;
  background:#fff;
  box-shadow:0 2px 5px #0001;
}

.sp-clock-hour,
.sp-clock-minute {
  position:absolute;
  bottom:50%;
  left:50%;
  width:2px;
  background:#465973;
  border-radius:3px;
  transform-origin:bottom;
}

.sp-clock-hour {
  height:8px;
  transform:rotate(45deg);
}

.sp-clock-minute {
  height:12px;
  transform:rotate(120deg);
}

.sp-clock-centre {
  position:absolute;
  top:50%;
  left:50%;
  width:4px;
  height:4px;
  transform:translate(-50%,-50%);
  border-radius:50%;
  background:#465973;
}

/* SMALL CLASSROOM PLANT */

.sp-wall-plant {
  width:30px;
  flex-shrink:0;
  display:flex;
  flex-direction:column;
  align-items:center;
}

.sp-plant-leaves {
  width:29px;
  height:28px;
  position:relative;
}

.sp-plant-leaves i {
  position:absolute;
  bottom:0;
  left:10px;
  width:11px;
  height:24px;
  border-radius:100% 0;
  background:#4e9c78;
  transform:rotate(-35deg);
  transform-origin:bottom;
}

.sp-plant-leaves i:nth-child(2) {
  background:#2f7958;
  transform:rotate(26deg);
}

.sp-plant-leaves i:nth-child(3) {
  height:27px;
  background:#81b490;
  transform:rotate(-7deg);
}

.sp-plant-pot {
  width:20px;
  height:17px;
  background:linear-gradient(
    90deg,#c8a88e,#e2c4aa
  );
  border-radius:2px 2px 6px 6px;
  box-shadow:0 3px 5px #0001;
}

/* TEACHER'S DESK */

.sp-teacher-area {
  position:relative;
  display:flex;
  flex-direction:column;
  align-items:center;
  margin:18px auto 32px;
  padding-top:7px;
}

.sp-teacher-chair {
  width:42px;
  height:34px;
  border-radius:18px 18px 8px 8px;
  background:linear-gradient(
    145deg,#778fa8,#536d87
  );
  border:2px solid #60788f;
  margin-bottom:-9px;
  box-shadow:0 3px 4px #0001;
}

.sp-teacher-desk {
  position:relative;

  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:14px;

  min-width:200px;
  min-height:57px;

  padding:11px 15px;

  background:
    repeating-linear-gradient(
      1deg,
      #8b624c06 0px,
      #8b624c06 2px,
      transparent 2px,
      transparent 12px
    ),
    linear-gradient(
      135deg,#dec19e,#d2b28d
    );

  border:1px solid #b89976;
  border-bottom:5px solid #b28e68;

  border-radius:10px;

  color:#694b32;
  box-shadow:0 6px 10px #765a3920;
}

.sp-teacher-desk > span {
  display:flex;
  align-items:center;
  gap:6px;
  font-size:11px;
  font-weight:700;
}

.sp-desk-books {
  display:flex;
  flex-direction:column;
  gap:2px;
  transform:rotate(-9deg);
}

.sp-desk-books i {
  width:19px;
  height:10px;
  background:#6089b4;
  border-radius:2px;
  border-bottom:3px solid #edf2f7;
}

.sp-desk-books i:nth-child(2) {
  background:#44896a;
}

.sp-desk-paper {
  width:23px;
  height:28px;
  border-radius:2px;
  padding:5px 4px;
  background:#fffdf7;
  border:1px solid #eee8df;
  transform:rotate(7deg);
}

.sp-desk-paper i {
  display:block;
  height:1px;
  margin-bottom:4px;
  background:#bac7d7;
}

/* DESK GROUPS AND CLASSROOM AISLES */

.sp-grid {
  display:grid;
  gap:25px 20px;
  align-items:stretch;
}

.sp-desk {
  position:relative;
  min-width:0;

  border:1px solid #c3a783;
  border-bottom:5px solid #b69a77;

  border-radius:12px;
  padding:7px 7px 9px;

  background:
    repeating-linear-gradient(
      0deg,
      #81603e07 0px,
      #81603e07 1px,
      transparent 1px,
      transparent 12px
    ),
    linear-gradient(
      145deg,#e3cfb2,#dac0a1
    );

  box-shadow:0 5px 9px #70563a18;
}

.sp-desk-header {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:5px;
  color:#806348;
  font-size:9px;
  font-weight:700;
  margin:2px 0 8px;
}

.sp-desk-seats {
  display:grid;
  align-items:stretch;
  gap:6px;
}

/* ========================================
   INDIVIDUAL PUPIL SEATS
   ======================================== */

.sp-seat {
  position:relative;

  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:flex-start;

  gap:7px;
  min-width:0;
  min-height:155px;
  padding:10px 5px 7px;

  text-align:center;
  border:1px solid #dce4ec;
  border-radius:10px;
  background:#ffffff;

  box-shadow:0 2px 5px #203b6109;

  transition:
    background .2s,
    border-color .2s;
}

.sp-state-neutral {
  background:white;
  border-color:#dce4ec;
}

.sp-state-positive {
  background:#edf8f1;
  border-color:#8cc8a6;
}

.sp-state-negative {
  background:#fff0f2;
  border-color:#e4a8b0;
}

.sp-state-mixed {
  background:#f5effc;
  border-color:#c9b5e3;
}

.sp-seat.sp-absent {
  background:#edf0f4;
  border-color:#c6ced8;
}

.sp-seat.sp-absent .sp-avatar {
  background:#dce1e8;
  color:#7d8896;
}

/* COLOURFUL PUPIL AVATARS */

.sp-tone-0 {
  background:#e5edff;
  color:#426bb4;
}

.sp-tone-1 {
  background:#dcefe5;
  color:#287c58;
}

.sp-tone-2 {
  background:#eee5fb;
  color:#8054b6;
}

.sp-tone-3 {
  background:#ffecd1;
  color:#a97832;
}

.sp-tone-4 {
  background:#dceff2;
  color:#287b91;
}

.sp-tone-5 {
  background:#fae3e9;
  color:#b75e76;
}

.sp-avatar {
  display:grid;
  place-items:center;
  width:35px;
  height:35px;
  flex-shrink:0;
  border-radius:11px;
  font-size:12px;
  font-weight:750;
}

.sp-seat-top {
  display:flex;
  align-items:center;
  justify-content:center;
  width:100%;
}

.sp-name {
  display:grid;
  place-items:center;

  width:100%;
  min-height:30px;

  font-size:11px;
  line-height:1.4;
  overflow-wrap:anywhere;
  color:#203b61;
}

.sp-seat-label {
  font-size:10px;
  font-weight:700;
  color:#718096;
}

.sp-container .sp-seat select {
  width:100%;
  padding:8px 3px;
  font-size:11px;
  border-radius:7px;
  margin-top:4px;
}

/* DAILY ASSESSMENT BUTTONS */

.sp-assessment {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:4px;
  width:100%;
  margin-top:auto;
}

.sp-container .sp-assessment button {
  display:flex;
  justify-content:center;
  align-items:center;
  gap:3px;

  min-width:0;
  min-height:39px;

  padding:6px 2px;
  border:1px solid transparent;
  border-radius:8px;

  font-size:13px;
  font-weight:750;
  font-variant-numeric:tabular-nums;
}

.sp-container .sp-assessment button:hover {
  filter:brightness(.96);
}

/* ATTENDANCE AND UNDO */

.sp-seat-actions {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:3px;
  width:100%;
}

.sp-container .sp-seat-actions button {
  border:0;
  min-height:32px;
  padding:5px;
  border-radius:7px;
  background:#eef2f7;
  color:#667991;
  font-size:9px;
  gap:3px;
}

.sp-container .sp-attendance-button {
  flex:1;
  min-width:0;
}

.sp-container .sp-undo-button {
  flex-shrink:0;
  min-width:27px;
  color:#8054b6;
  background:#eee8f8;
}

.sp-absence {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:4px;
  width:100%;
  min-height:39px;
  padding:7px 3px;
  border-radius:8px;
  background:#e0e5ec;
  color:#667587;
  font-size:10px;
  font-weight:700;
  margin-top:auto;
}

/* EMPTY DESKS */

.sp-seat.sp-empty {
  background:#faf7f1;
  border:1px dashed #c4b299;
  justify-content:center;
  color:#947f66;
}

.sp-empty-avatar {
  width:40px;
  height:40px;
  display:grid;
  place-items:center;
  color:#ab9477;
  background:#f0e7da;
  border-radius:12px;
}

.sp-container .sp-assign-seat {
  display:flex;
  flex-direction:column;
  justify-content:center;
  align-items:center;
  gap:10px;
  background:transparent;
  border:0;
  color:#927b60;
  font-size:10px;
  padding:15px 2px;
  width:100%;
  flex:1;
}

/* UNASSIGNED PUPILS */

.sp-unassigned {
  margin-top:20px;
  padding:18px;
  border:1px solid #eedfc5;
  border-radius:16px;
  background:#fff9ed;
}

.sp-unassigned-header {
  display:flex;
  align-items:center;
  gap:11px;
  margin-bottom:14px;
}

.sp-unassigned-icon {
  width:42px;
  height:42px;
  display:grid;
  place-items:center;
  border-radius:13px;
  background:#f8e9ce;
  color:#a67728;
  flex-shrink:0;
}

.sp-unassigned h3 {
  font-size:15px;
  color:#8e6529;
  margin:0 0 5px;
}

.sp-unassigned p {
  font-size:11px;
  color:#8d7d64;
  line-height:1.5;
  margin:0;
}

.sp-unassigned-list {
  display:flex;
  flex-wrap:wrap;
  gap:8px;
}

.sp-unassigned-pupil {
  display:flex;
  align-items:center;
  gap:7px;
  font-size:12px;
  line-height:1.5;
  padding:7px 10px 7px 7px;
  background:#fff;
  border:1px solid #eee4d2;
  border-radius:10px;
  color:#52647c;
}

.sp-small-avatar {
  width:27px;
  height:27px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  border-radius:8px;
  font-weight:700;
  font-size:10px;
}

.sp-footer-note {
  text-align:center;
  color:#718096;
  font-size:11px;
  line-height:1.8;
  margin:18px auto;
  max-width:720px;
}

/* TABLET RESPONSIVENESS */

@media(max-width:1200px) {
  .sp-stats {
    grid-template-columns:
      repeat(2,minmax(0,1fr));
  }
}

/* MOBILE RESPONSIVENESS */

@media(max-width:600px) {

  .sp-page-title {
    gap:10px;
  }

  .sp-header-icon {
    width:46px;
    height:46px;
    border-radius:13px;
  }

  .sp-header-icon svg {
    width:24px;
    height:24px;
  }

  .sp-page-title h1 {
    font-size:21px;
  }

  .sp-page-title p {
    font-size:11px;
  }

  .sp-stats {
    gap:8px;
  }

  .sp-stat {
    padding:11px 9px;
    gap:8px;
  }

  .sp-stat-icon {
    width:33px;
    height:33px;
    border-radius:9px;
  }

  .sp-stat-icon svg {
    width:18px;
    height:18px;
  }

  .sp-stat strong {
    font-size:19px;
  }

  .sp-stat small {
    font-size:10px;
  }

  .sp-control-panel {
    padding:14px;
  }

  .sp-layout-controls {
    gap:8px;
  }

  .sp-layout-controls label {
    font-size:10px;
  }

  .sp-layout-controls select {
    padding:10px 6px;
  }

  .sp-toolbar {
    gap:7px;
  }

  .sp-toolbar button {
    flex:1 1 auto;
    padding:10px 8px;
    font-size:11px;
  }

  .sp-room-heading h2 {
    font-size:17px;
  }

  .sp-room-heading small {
    font-size:10px;
  }

  .sp-classroom {
    border-radius:15px;
  }

  .sp-room-scroll {
    padding:12px;
  }

  .sp-legend {
    gap:8px 11px;
  }

  .sp-legend span {
    font-size:9px;
  }

  .sp-criterion-icon {
    width:40px;
    height:40px;
  }
}

@media(prefers-reduced-motion:reduce) {

  .sp-container button,
  .sp-seat,
  .sp-desk {
    transition:none!important;
  }
}

`;
