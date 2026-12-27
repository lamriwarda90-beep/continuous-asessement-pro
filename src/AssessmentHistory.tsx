import React, { useState } from "react";
import type { Criterion } from "./AssessmentSettings";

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
  criteria: Criterion[];
};

type HistoryItem = Observation & {
  pupil: string;
  pupilId: string;
  criterionName: string;
  archived: boolean;
};

type Filter = "all" | "positive" | "negative";

// ==========================================
// PROFESSIONAL ICONS
// ==========================================

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const icons: Record<string, React.ReactNode> = {
    history: (
      <>
        <path d="M3 12a9 9 0 1 1 3 7M3 5v7h7" />
        <path d="M12 7v5l4 2" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    cross: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 9 6 6M15 9l-6 6" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2" />
      </>
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),

    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 14 3 3 5-6" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l4 2" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
        <path d="M16 5a3 3 0 0 1 0 6M17 15a5 5 0 0 1 4 5" />
      </>
    ),

    refresh: (
      <path d="M20 8a8 8 0 0 0-14-2L3 10M3 4v6h6M4 16a8 8 0 0 0 14 2l3-4M15 14h6v6" />
    ),

    archive: (
      <>
        <rect x="3" y="3" width="18" height="5" rx="1" />
        <path d="M5 8v13h14V8M9 13h6" />
      </>
    ),

    down: <path d="m6 9 6 6 6-6" />,

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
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
      aria-hidden="true"
    >
      {icons[name] || icons.history}
    </svg>
  );
}

// ==========================================
// PUPIL AVATARS
// ==========================================

const COLORS = [
  { bg: "#e4edff", color: "#4169ac" },
  { bg: "#f3e6fb", color: "#8050ad" },
  { bg: "#dff3ec", color: "#287f65" },
  { bg: "#ffecd9", color: "#ab7331" },
  { bg: "#fce5ed", color: "#b45e82" },
  { bg: "#dff2f7", color: "#32879f" },
];

function avatarColor(id: string) {
  const number = Array.from(id).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0
  );

  return COLORS[number % COLORS.length];
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

// ==========================================
// DATE MANAGEMENT
// ==========================================

function dateKey(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDay(key: string) {
  if (key === "unknown") return "Unknown date";

  const date = new Date(`${key}T12:00:00`);

  const today = new Date();

  const yesterday = new Date();

  yesterday.setDate(yesterday.getDate() - 1);

  const formatted = date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (key === dateKey(today.toISOString())) {
    return `Today · ${formatted}`;
  }

  if (key === dateKey(yesterday.toISOString())) {
    return `Yesterday · ${formatted}`;
  }

  return formatted;
}

function normalise(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AssessmentHistory({ pupils, term, criteria }: Props) {
  const [search, setSearch] = useState("");

  const [criterion, setCriterion] = useState("");

  const [date, setDate] = useState("");

  const [filter, setFilter] = useState<Filter>("all");

  const [limit, setLimit] = useState(50);

  // ========================================
  // COLLECT ASSESSMENT EVIDENCE
  // ========================================

  const history: HistoryItem[] = [];

  const criterionMap = new Map(criteria.map((c) => [c.id, c]));

  pupils.forEach((pupil) => {
    pupil.records
      .filter((record) => record.term === term)
      .forEach((record) => {
        const found = criterionMap.get(record.criterion);

        history.push({
          ...record,
          pupil: pupil.name,
          pupilId: pupil.id,
          criterionName: found?.name || record.criterion,
          archived: Boolean(found?.archived),
        });
      });
  });

  history.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));

  // ========================================
  // STATISTICS
  // ========================================

  const positiveCount = history.filter((item) => item.positive).length;

  const negativeCount = history.length - positiveCount;

  const assessedPupils = new Set(history.map((item) => item.pupilId)).size;

  const positiveRate = history.length
    ? Math.round((positiveCount / history.length) * 100)
    : 0;

  // ========================================
  // FILTERS
  // ========================================

  const filtered = history.filter((item) => {
    const matchesSearch = normalise(item.pupil).includes(normalise(search));

    const matchesCriterion = !criterion || item.criterion === criterion;

    const matchesDate = !date || dateKey(item.date) === date;

    const matchesType =
      filter === "all" ||
      (filter === "positive" && item.positive) ||
      (filter === "negative" && !item.positive);

    return matchesSearch && matchesCriterion && matchesDate && matchesType;
  });

  const visible = filtered.slice(0, limit);

  const groups = new Map<string, HistoryItem[]>();

  visible.forEach((item) => {
    const key = dateKey(item.date);

    const existing = groups.get(key) || [];

    existing.push(item);

    groups.set(key, existing);
  });

  const hasFilters =
    Boolean(search) || Boolean(criterion) || Boolean(date) || filter !== "all";

  function resetFilters() {
    setSearch("");
    setCriterion("");
    setDate("");
    setFilter("all");
    setLimit(50);
  }

  const statistics = [
    {
      label: "Observations",
      value: history.length,
      icon: "clipboard",
      colour: "blue",
    },
    {
      label: "Positive",
      value: positiveCount,
      icon: "check",
      colour: "green",
    },
    {
      label: "Negative",
      value: negativeCount,
      icon: "cross",
      colour: "rose",
    },
    {
      label: "Pupils assessed",
      value: assessedPupils,
      icon: "users",
      colour: "purple",
    },
  ];

  return (
    <div className="ahp">
      <style>{historyCSS}</style>

      {/* LIVE STATISTICS */}

      <div className="ahp-stats">
        {statistics.map((stat) => (
          <div key={stat.label} className={`ahp-stat ahp-${stat.colour}`}>
            <div className="ahp-stat-icon">
              <Icon name={stat.icon} size={24} />
            </div>

            <div>
              <strong>{stat.value}</strong>
              <small>{stat.label}</small>
            </div>
          </div>
        ))}
      </div>

      {/* OBSERVATION DISTRIBUTION */}

      <section className="ahp-distribution">
        <div className="ahp-distribution-heading">
          <div>
            <h3>Observation distribution</h3>

            <p>{term} · All recorded evidence</p>
          </div>

          <strong>{history.length ? `${positiveRate}% positive` : "—"}</strong>
        </div>

        <div
          className="ahp-distribution-track"
          role="img"
          aria-label={
            `${positiveCount} positive and ` +
            `${negativeCount} negative observations`
          }
        >
          {history.length > 0 && (
            <>
              <div
                className="ahp-positive-fill"
                style={{
                  width: `${(positiveCount / history.length) * 100}%`,
                }}
              />

              <div
                className="ahp-negative-fill"
                style={{
                  width: `${(negativeCount / history.length) * 100}%`,
                }}
              />
            </>
          )}
        </div>

        <div className="ahp-legend">
          <span>
            <i className="ahp-dot-green" />
            {positiveCount} positive
          </span>

          <span>
            <i className="ahp-dot-rose" />
            {negativeCount} negative
          </span>
        </div>
      </section>

      {/* SEARCH AND FILTERS */}

      <section className="ahp-filter-panel">
        <div className="ahp-panel-heading">
          <div className="ahp-heading-icon">
            <Icon name="search" size={22} />
          </div>

          <div>
            <h2>Find assessment evidence</h2>

            <p>
              {filtered.length} of {history.length} observations
            </p>
          </div>

          {hasFilters && (
            <button type="button" className="ahp-reset" onClick={resetFilters}>
              <Icon name="refresh" size={16} />
              Reset
            </button>
          )}
        </div>

        <div className="ahp-filter-grid">
          <label className="ahp-field">
            <span>Pupil name</span>

            <div className="ahp-input-wrap">
              <Icon name="search" size={18} />

              <input
                type="search"
                value={search}
                placeholder="Search pupil..."
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(50);
                }}
              />
            </div>
          </label>

          <label className="ahp-field">
            <span>Assessment criterion</span>

            <div className="ahp-input-wrap">
              <Icon name="target" size={18} />

              <select
                value={criterion}
                onChange={(e) => {
                  setCriterion(e.target.value);
                  setLimit(50);
                }}
              >
                <option value="">All criteria</option>

                {criteria.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.archived ? " (Archived)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="ahp-field">
            <span>Observation date</span>

            <div className="ahp-input-wrap">
              <Icon name="calendar" size={18} />

              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setLimit(50);
                }}
              />
            </div>
          </label>
        </div>

        {/* TYPE FILTER */}

        <div className="ahp-type-filters">
          <button
            type="button"
            aria-pressed={filter === "all"}
            className={filter === "all" ? "ahp-selected-all" : ""}
            onClick={() => {
              setFilter("all");
              setLimit(50);
            }}
          >
            <Icon name="clipboard" size={17} />
            All
          </button>

          <button
            type="button"
            aria-pressed={filter === "positive"}
            className={filter === "positive" ? "ahp-selected-positive" : ""}
            onClick={() => {
              setFilter("positive");
              setLimit(50);
            }}
          >
            <Icon name="check" size={17} />
            Positive
          </button>

          <button
            type="button"
            aria-pressed={filter === "negative"}
            className={filter === "negative" ? "ahp-selected-negative" : ""}
            onClick={() => {
              setFilter("negative");
              setLimit(50);
            }}
          >
            <Icon name="cross" size={17} />
            Negative
          </button>
        </div>
      </section>

      {/* ASSESSMENT TIMELINE */}

      <div className="ahp-timeline-heading">
        <div className="ahp-heading-icon">
          <Icon name="history" size={23} />
        </div>

        <div>
          <h2>Assessment timeline</h2>

          <p>Most recent observations first</p>
        </div>
      </div>

      {Array.from(groups.entries()).map(([day, items]) => {
        const positive = items.filter((item) => item.positive).length;

        const negative = items.length - positive;

        return (
          <section className="ahp-day" key={day}>
            <div className="ahp-day-heading">
              <div className="ahp-day-date">
                <Icon name="calendar" size={18} />

                <strong>{formatDay(day)}</strong>
              </div>

              <div className="ahp-day-counts">
                <span className="ahp-day-positive">
                  <Icon name="check" size={14} />

                  {positive}
                </span>

                <span className="ahp-day-negative">
                  <Icon name="cross" size={14} />

                  {negative}
                </span>
              </div>
            </div>

            <div className="ahp-timeline">
              {items.map((item, index) => {
                const avatar = avatarColor(item.pupilId);

                return (
                  <article
                    key={`${item.pupilId}-${item.date}-${index}`}
                    className={
                      "ahp-entry " +
                      (item.positive
                        ? "ahp-entry-positive"
                        : "ahp-entry-negative")
                    }
                  >
                    <div className="ahp-timeline-dot" />

                    <div
                      className="ahp-avatar"
                      style={{
                        background: avatar.bg,
                        color: avatar.color,
                      }}
                    >
                      {initials(item.pupil)}
                    </div>

                    <div className="ahp-entry-info">
                      <h3>{item.pupil}</h3>

                      <div className="ahp-criterion">
                        <Icon name="clipboard" size={15} />

                        {item.criterionName}

                        {item.archived && (
                          <span className="ahp-archived">
                            <Icon name="archive" size={12} />
                            Archived
                          </span>
                        )}
                      </div>

                      <div className="ahp-time">
                        <Icon name="clock" size={13} />

                        {day === "unknown"
                          ? "Unknown time"
                          : new Date(item.date).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                      </div>
                    </div>

                    <div
                      className={
                        "ahp-result " +
                        (item.positive
                          ? "ahp-result-positive"
                          : "ahp-result-negative")
                      }
                    >
                      <Icon
                        name={item.positive ? "check" : "cross"}
                        size={20}
                      />

                      <span>{item.positive ? "Positive" : "Negative"}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* LOAD MORE */}

      {filtered.length > limit && (
        <button
          type="button"
          className="ahp-load-more"
          onClick={() => setLimit((old) => old + 50)}
        >
          <Icon name="down" size={18} />
          Show more observations ({filtered.length - limit} remaining)
        </button>
      )}

      {/* EMPTY STATE */}

      {!filtered.length && (
        <section className="ahp-empty">
          <div className="ahp-empty-icon">
            <Icon name={hasFilters ? "search" : "history"} size={38} />
          </div>

          <h3>
            {hasFilters
              ? "No matching observations"
              : "No assessment evidence yet"}
          </h3>

          <p>
            {hasFilters
              ? "Try changing your search or filters."
              : "Your recorded assessment observations will appear here."}
          </p>

          {hasFilters && (
            <button type="button" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </section>
      )}
    </div>
  );
}

// ==========================================
// PROFESSIONAL TIMELINE DESIGN
// ==========================================

const historyCSS = `

.ahp {
  min-width:0;
  color:#263a55;
}

.ahp * {
  box-sizing:border-box;
}

.ahp h2,
.ahp h3,
.ahp p {
  margin:0;
}

.ahp svg {
  flex-shrink:0;
}

.ahp button {
  cursor:pointer;
  touch-action:manipulation;
}

.ahp button:focus-visible,
.ahp input:focus-visible,
.ahp select:focus-visible {
  outline:3px solid #a5c1ec;
  outline-offset:3px;
}

/* STATISTICS */

.ahp-stats {
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:12px;
  margin-bottom:18px;
}

.ahp-stat {
  display:flex;
  align-items:center;
  gap:12px;
  min-width:0;
  padding:18px 13px;
  border:1px solid #e0e7ef;
  border-radius:17px;
  background:white;
  box-shadow:0 4px 14px #192b4505;
}

.ahp-stat-icon {
  width:44px;
  height:44px;
  display:grid;
  place-items:center;
  border-radius:13px;
  flex-shrink:0;
}

.ahp-stat strong {
  display:block;
  font-size:28px;
  font-weight:800;
  line-height:1.1;
  margin-bottom:6px;
  font-variant-numeric:tabular-nums;
}

.ahp-stat small {
  display:block;
  color:#74859b;
  font-size:11px;
  line-height:1.5;
}

.ahp-blue {
  background:linear-gradient(145deg,#eef4ff,#fff);
  border-color:#dce6f7;
}

.ahp-blue .ahp-stat-icon {
  background:#e0eaff;
  color:#4771b9;
}

.ahp-blue strong {
  color:#4771b9;
}

.ahp-green {
  background:linear-gradient(145deg,#eaf8f0,#fff);
  border-color:#d9eddf;
}

.ahp-green .ahp-stat-icon {
  background:#daf1e4;
  color:#27865d;
}

.ahp-green strong {
  color:#27865d;
}

.ahp-rose {
  background:linear-gradient(145deg,#fff0f3,#fff);
  border-color:#f1dce2;
}

.ahp-rose .ahp-stat-icon {
  background:#fbe2e9;
  color:#bd5a71;
}

.ahp-rose strong {
  color:#bd5a71;
}

.ahp-purple {
  background:linear-gradient(145deg,#f3effb,#fff);
  border-color:#e7dff3;
}

.ahp-purple .ahp-stat-icon {
  background:#ebe2fa;
  color:#8564b4;
}

.ahp-purple strong {
  color:#8564b4;
}

/* DISTRIBUTION BAR */

.ahp-distribution {
  background:white;
  border:1px solid #e0e7ef;
  padding:19px;
  border-radius:18px;
  margin-bottom:18px;
}

.ahp-distribution-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:12px;
  margin-bottom:17px;
}

.ahp-distribution-heading h3 {
  font-size:15px;
  color:#304866;
  margin-bottom:6px;
}

.ahp-distribution-heading p {
  font-size:11px;
  color:#8190a5;
}

.ahp-distribution-heading > strong {
  font-size:17px;
  color:#288661;
}

.ahp-distribution-track {
  display:flex;
  height:12px;
  background:#e9eff5;
  border-radius:30px;
  overflow:hidden;
}

.ahp-positive-fill {
  background:linear-gradient(90deg,#389c78,#67c69e);
}

.ahp-negative-fill {
  background:linear-gradient(90deg,#e28b9d,#ce647b);
}

.ahp-legend {
  display:flex;
  flex-wrap:wrap;
  gap:20px;
  margin-top:13px;
}

.ahp-legend span {
  display:inline-flex;
  align-items:center;
  gap:7px;
  font-size:11px;
  color:#70819a;
}

.ahp-legend i {
  display:block;
  width:9px;
  height:9px;
  border-radius:50%;
}

.ahp-dot-green {
  background:#46ad84;
}

.ahp-dot-rose {
  background:#d9768b;
}

/* FILTER PANEL */

.ahp-filter-panel {
  padding:19px;
  border-radius:19px;
  background:white;
  border:1px solid #e0e7ef;
  margin-bottom:25px;
}

.ahp-panel-heading,
.ahp-timeline-heading {
  display:flex;
  align-items:center;
  gap:12px;
  margin-bottom:19px;
}

.ahp-heading-icon {
  width:44px;
  height:44px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  background:#eaf0fc;
  color:#5278b6;
  border-radius:13px;
}

.ahp-panel-heading h2,
.ahp-timeline-heading h2 {
  font-size:18px;
  color:#2b4261;
  font-weight:750;
  margin-bottom:5px;
}

.ahp-panel-heading p,
.ahp-timeline-heading p {
  font-size:11px;
  color:#7e8fa6;
}

.ahp .ahp-reset {
  display:flex;
  align-items:center;
  gap:6px;
  margin-left:auto;
  background:#f1f5fa;
  color:#617da5;
  border:1px solid #e1e9f3;
  padding:9px 12px;
  font-size:11px;
  border-radius:10px;
}

.ahp-filter-grid {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:12px;
}

.ahp-field {
  min-width:0;
}

.ahp-field > span {
  display:block;
  font-size:11px;
  font-weight:650;
  color:#677b96;
  margin-bottom:8px;
}

.ahp-input-wrap {
  display:flex;
  align-items:center;
  gap:8px;
  padding:0 11px;
  min-width:0;
  background:#f7f9fc;
  border:1px solid #dfe7f0;
  border-radius:11px;
  color:#8196b4;
}

.ahp-input-wrap input,
.ahp-input-wrap select {
  width:100%;
  min-width:0;
  border:0;
  padding:13px 3px;
  margin:0;
  background:transparent;
  color:#334b6a;
  font-size:13px;
}

.ahp-type-filters {
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  margin-top:17px;
}

.ahp-type-filters button {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  font-size:12px;
  padding:10px 15px;
  background:#f3f6fa;
  color:#74849a;
  border:1px solid #e6ebf2;
  border-radius:10px;
}

.ahp-type-filters .ahp-selected-all {
  background:#e7efff;
  color:#4269ad;
  border-color:#d2e1fc;
}

.ahp-type-filters .ahp-selected-positive {
  background:#e2f4e9;
  color:#27865d;
  border-color:#c9e8d5;
}

.ahp-type-filters .ahp-selected-negative {
  background:#fce7ed;
  color:#b95167;
  border-color:#f1d2db;
}

/* TIMELINE */

.ahp-timeline-heading .ahp-heading-icon {
  color:#b17d3d;
  background:#fff0dd;
}

.ahp-day {
  margin-bottom:24px;
}

.ahp-day-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
  margin:0 0 12px;
}

.ahp-day-date {
  display:flex;
  align-items:center;
  gap:8px;
  color:#536e95;
}

.ahp-day-date strong {
  font-size:13px;
  font-weight:700;
  line-height:1.5;
}

.ahp-day-counts {
  display:flex;
  gap:7px;
}

.ahp-day-counts span {
  display:flex;
  align-items:center;
  gap:5px;
  padding:5px 9px;
  border-radius:8px;
  font-size:11px;
  font-weight:700;
}

.ahp-day-positive {
  background:#e1f4e9;
  color:#27865d;
}

.ahp-day-negative {
  background:#fce7ed;
  color:#b95167;
}

.ahp-timeline {
  position:relative;
  padding-left:24px;
}

.ahp-timeline::before {
  content:"";
  position:absolute;
  top:0;
  bottom:0;
  left:6px;
  width:2px;
  background:#dce6f1;
  border-radius:5px;
}

/* OBSERVATION CARDS */

.ahp-entry {
  position:relative;
  display:flex;
  align-items:center;
  gap:14px;
  border:1px solid #e0e7ef;
  background:white;
  border-radius:16px;
  padding:15px;
  margin-bottom:11px;
  box-shadow:0 3px 12px #192b4505;
  transition:
    box-shadow .2s,
    transform .2s;
}

.ahp-entry:hover {
  transform:translateY(-2px);
  box-shadow:0 6px 18px #192b450c;
}

.ahp-timeline-dot {
  position:absolute;
  top:50%;
  left:-25px;
  width:15px;
  height:15px;
  transform:translateY(-50%);
  border-radius:50%;
  border:3px solid white;
}

.ahp-entry-positive .ahp-timeline-dot {
  background:#43a77e;
  box-shadow:0 0 0 2px #d5ecdf;
}

.ahp-entry-negative .ahp-timeline-dot {
  background:#d6758b;
  box-shadow:0 0 0 2px #f5dce3;
}

.ahp-avatar {
  width:49px;
  height:49px;
  border-radius:15px;
  display:grid;
  place-items:center;
  flex-shrink:0;
  font-size:16px;
  font-weight:800;
}

.ahp-entry-info {
  flex:1;
  min-width:0;
}

.ahp-entry-info h3 {
  color:#2d4261;
  font-size:15px;
  line-height:1.4;
  margin-bottom:6px;
  overflow-wrap:anywhere;
}

.ahp-criterion {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:6px;
  color:#637b9d;
  font-size:12px;
  font-weight:550;
  line-height:1.5;
  overflow-wrap:anywhere;
}

.ahp-time {
  display:flex;
  align-items:center;
  gap:5px;
  margin-top:6px;
  font-size:10px;
  color:#8797ab;
}

.ahp-archived {
  display:inline-flex;
  align-items:center;
  gap:4px;
  padding:4px 7px;
  border-radius:6px;
  font-size:9px;
  color:#8e6a30;
  background:#fff1d9;
}

.ahp-result {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  padding:11px 14px;
  border-radius:11px;
  font-size:12px;
  font-weight:700;
  flex-shrink:0;
}

.ahp-result-positive {
  background:#e4f5eb;
  color:#27865d;
  border:1px solid #d2ebdb;
}

.ahp-result-negative {
  background:#fce9ee;
  color:#b95167;
  border:1px solid #f1d7df;
}

/* LOAD MORE */

.ahp .ahp-load-more {
  width:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:9px;
  background:#edf3fc;
  color:#5278b2;
  border:1px solid #dce6f5;
  border-radius:12px;
  padding:15px;
  margin:12px 0 20px;
  font-size:13px;
}

/* EMPTY STATE */

.ahp-empty {
  text-align:center;
  padding:42px 20px;
  background:white;
  border:1px dashed #d9e4f1;
  border-radius:18px;
}

.ahp-empty-icon {
  display:grid;
  place-items:center;
  width:75px;
  height:75px;
  margin:0 auto 18px;
  background:#eaf0fc;
  border-radius:23px;
  color:#7994bf;
}

.ahp-empty h3 {
  font-size:17px;
  color:#486284;
  margin-bottom:9px;
}

.ahp-empty p {
  color:#8494aa;
  font-size:13px;
  line-height:1.7;
}

.ahp-empty button {
  color:#466da5;
  background:#edf3fc;
  margin-top:17px;
  padding:11px 15px;
  font-size:12px;
}

/* TABLET RESPONSIVENESS */

@media(max-width:1000px) {
  .ahp-stat {
    padding:14px 10px;
    gap:8px;
  }

  .ahp-stat-icon {
    width:37px;
    height:37px;
    border-radius:11px;
  }

  .ahp-stat-icon svg {
    width:21px;
    height:21px;
  }

  .ahp-stat strong {
    font-size:24px;
  }
}

@media(max-width:800px) {
  .ahp-stats {
    grid-template-columns:repeat(2,minmax(0,1fr));
  }

  .ahp-filter-grid {
    grid-template-columns:repeat(2,minmax(0,1fr));
  }

  .ahp-field:first-child {
    grid-column:1/-1;
  }
}

/* MOBILE RESPONSIVENESS */

@media(max-width:520px) {
  .ahp-stats {
    gap:9px;
  }

  .ahp-stat {
    padding:13px 10px;
    border-radius:14px;
  }

  .ahp-stat strong {
    font-size:23px;
  }

  .ahp-stat small {
    font-size:10px;
  }

  .ahp-distribution,
  .ahp-filter-panel {
    padding:14px;
    border-radius:15px;
  }

  .ahp-filter-grid {
    grid-template-columns:1fr;
    gap:13px;
  }

  .ahp-type-filters {
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:6px;
  }

  .ahp-type-filters button {
    padding:11px 4px;
    font-size:11px;
    gap:4px;
  }

  .ahp-panel-heading h2,
  .ahp-timeline-heading h2 {
    font-size:16px;
  }

  .ahp-panel-heading,
  .ahp-timeline-heading {
    gap:9px;
  }

  .ahp-heading-icon {
    width:39px;
    height:39px;
    border-radius:11px;
  }

  .ahp-timeline {
    padding-left:20px;
  }

  .ahp-timeline-dot {
    left:-21px;
    width:13px;
    height:13px;
  }

  .ahp-entry {
    gap:10px;
    padding:13px 10px;
    border-radius:14px;
  }

  .ahp-avatar {
    width:39px;
    height:39px;
    font-size:13px;
    border-radius:11px;
  }

  .ahp-entry-info h3 {
    font-size:13px;
  }

  .ahp-criterion {
    font-size:11px;
    gap:5px;
  }

  .ahp-time {
    font-size:10px;
  }

  .ahp-result {
    flex-direction:column;
    padding:8px;
    gap:4px;
    font-size:9px;
    border-radius:10px;
  }

  .ahp-day-date strong {
    font-size:12px;
  }

  .ahp-distribution-heading > strong {
    font-size:15px;
  }
}

@media(prefers-reduced-motion:reduce) {
  .ahp-entry {
    transition:none;
  }
}

`;
