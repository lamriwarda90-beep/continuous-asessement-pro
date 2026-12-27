import React, { useState } from "react";

import { Criterion } from "./AssessmentSettings";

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

type SchoolClass = {
  id: string;
  name: string;
  pupils: Pupil[];
};

type MarkResult = {
  complete: boolean;
  provisional: string;
  final: string;
  rawFinal: number | null;
  mark: string;
  assessedCount: number;
  coverage: number;
};

type Props = {
  schoolClass?: SchoolClass;
  term: string;
  criteria: Criterion[];
  calculate: (pupil: Pupil) => MarkResult;
  criterionMark: (pupil: Pupil, criterion: Criterion) => string;
};

type SortMode = "original" | "az" | "za" | "highest" | "lowest" | "coverage";

type StatusFilter = "all" | "complete" | "incomplete";

type IconName =
  | "table"
  | "chart"
  | "check"
  | "clock"
  | "search"
  | "sort"
  | "users"
  | "hand"
  | "speech"
  | "book"
  | "project"
  | "shield"
  | "home"
  | "pencil"
  | "target"
  | "clipboard"
  | "info";

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const icons: Record<IconName, React.ReactNode> = {
    table: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M3 15h18M9 9v12M15 9v12" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18" />
        <rect x="7" y="12" width="3" height="6" rx="1" />
        <rect x="12" y="8" width="3" height="10" rx="1" />
        <rect x="17" y="4" width="3" height="14" rx="1" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l4 2" />
      </>
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),

    sort: (
      <>
        <path d="M5 4v16m-3-3 3 3 3-3M11 5h10M11 10h7M11 15h4" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M17 15a5 5 0 0 1 4 5" />
      </>
    ),

    hand: (
      <path d="M8 13V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v10a6 6 0 0 1-6 6h-1c-3 0-5-2-7-5l-3-5a2 2 0 0 1 3-2l2 3Z" />
    ),

    speech: (
      <>
        <path d="M4 4h16v12H10l-6 5V4Z" />
        <path d="M8 9h8M8 12h5" />
      </>
    ),

    book: (
      <>
        <rect x="5" y="3" width="15" height="18" rx="2" />
        <path d="M9 3v18M3 7h4M3 12h4M3 17h4M12 8h5M12 12h5M12 16h3" />
      </>
    ),

    project: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M7 7h4v4H7zM15 7h2M15 11h2M7 15h10M7 18h6" />
      </>
    ),

    shield: (
      <>
        <path d="m12 2 9 4v6c0 5-5 9-9 11-4-2-9-6-9-11V6Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9M9 21v-8h6v8" />
      </>
    ),

    pencil: <path d="m4 16 12-12 4 4L8 20H4v-4ZM13 7l4 4M4 16l4 4" />,

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),

    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 14 3 3 5-6" />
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
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

// ==========================================
// COLOUR CODED CRITERIA
// ==========================================

function criterionVisual(
  criterion: Criterion,
  index: number
): {
  icon: IconName;
  color: string;
} {
  const name = criterion.name.toLowerCase();

  if (name.includes("participation")) {
    return {
      icon: "hand",
      color: "blue",
    };
  }

  if (
    name.includes("speaking") ||
    name.includes("english") ||
    name.includes("communication")
  ) {
    return {
      icon: "speech",
      color: "teal",
    };
  }

  if (name.includes("copybook") || name.includes("notebook")) {
    return {
      icon: "book",
      color: "purple",
    };
  }

  if (name.includes("project") || name.includes("portfolio")) {
    return {
      icon: "project",
      color: "orange",
    };
  }

  if (name.includes("behaviour") || name.includes("behavior")) {
    return {
      icon: "shield",
      color: "green",
    };
  }

  if (name.includes("homework")) {
    return {
      icon: "home",
      color: "gold",
    };
  }

  if (name.includes("classwork")) {
    return {
      icon: "pencil",
      color: "sky",
    };
  }

  const colors = ["blue", "teal", "purple", "orange", "green", "gold", "sky"];

  return {
    icon: "clipboard",
    color: colors[index % colors.length],
  };
}

const AVATAR_COLORS = [
  { bg: "#e4edff", color: "#4169ac" },
  { bg: "#f3e6fb", color: "#8050ad" },
  { bg: "#dff3ec", color: "#287f65" },
  { bg: "#ffecd9", color: "#ab7331" },
  { bg: "#fce5ed", color: "#b45e82" },
  { bg: "#dff2f7", color: "#32879f" },
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function avatarColor(id: string) {
  const value = Array.from(id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

  return AVATAR_COLORS[value % AVATAR_COLORS.length];
}

function normalise(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// ==========================================
// ASSESSMENT MARKS COMPONENT
// ==========================================

export default function AssessmentMarks({
  schoolClass,
  term,
  criteria,
  calculate,
  criterionMark,
}: Props) {
  const [search, setSearch] = useState("");

  const [sort, setSort] = useState<SortMode>("original");

  const [status, setStatus] = useState<StatusFilter>("all");

  const activeCriteria = criteria.filter((c) => !c.archived);

  const pupils = schoolClass?.pupils || [];

  const rows = pupils.map((pupil) => ({
    pupil,
    result: calculate(pupil),
  }));

  const completed = rows.filter((row) => row.result.complete);

  const incomplete = rows.filter((row) => !row.result.complete);

  const finalMarks = completed
    .map((row) => row.result.rawFinal)
    .filter((mark): mark is number => mark !== null);

  const classAverage = finalMarks.length
    ? finalMarks.reduce((sum, mark) => sum + mark, 0) / finalMarks.length
    : null;

  const overallCoverage = rows.length
    ? Math.round(
        rows.reduce((sum, row) => sum + row.result.coverage, 0) / rows.length
      )
    : 0;

  const completionRate = pupils.length
    ? Math.round((completed.length / pupils.length) * 100)
    : 0;

  const totalWeight = activeCriteria.reduce((sum, c) => sum + c.weight, 0);

  // ========================================
  // SEARCH, FILTERING AND SORTING
  // ========================================

  const visibleRows = rows.filter((row) => {
    const matchesSearch = normalise(row.pupil.name).includes(normalise(search));

    const matchesStatus =
      status === "all" ||
      (status === "complete" && row.result.complete) ||
      (status === "incomplete" && !row.result.complete);

    return matchesSearch && matchesStatus;
  });

  visibleRows.sort((a, b) => {
    if (sort === "az") {
      return a.pupil.name.localeCompare(b.pupil.name);
    }

    if (sort === "za") {
      return b.pupil.name.localeCompare(a.pupil.name);
    }

    if (sort === "coverage") {
      return (
        b.result.coverage - a.result.coverage ||
        a.pupil.name.localeCompare(b.pupil.name)
      );
    }

    if (sort === "highest" || sort === "lowest") {
      const first = a.result.rawFinal;

      const second = b.result.rawFinal;

      // Incomplete results remain at the end.
      if (first === null && second === null) {
        return a.pupil.name.localeCompare(b.pupil.name);
      }

      if (first === null) return 1;

      if (second === null) return -1;

      const difference = sort === "highest" ? second - first : first - second;

      return difference || a.pupil.name.localeCompare(b.pupil.name);
    }

    return 0;
  });

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setSort("original");
  }

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <div className="amp-container">
      <style>{marksCSS}</style>

      {/* LIVE CLASS STATISTICS */}

      <div className="amp-stats">
        <section className="amp-stat amp-stat-blue">
          <div className="amp-stat-icon">
            <Icon name="chart" size={24} />
          </div>

          <div>
            <small>Class average</small>

            <div className="amp-stat-value">
              <strong>
                {classAverage === null ? "—" : classAverage.toFixed(2)}
              </strong>

              <span>/20</span>
            </div>

            <small className="amp-stat-detail">
              {finalMarks.length} final marks
            </small>
          </div>
        </section>

        <section className="amp-stat amp-stat-green">
          <div className="amp-stat-icon">
            <Icon name="check" size={24} />
          </div>

          <div>
            <small>Completed</small>

            <div className="amp-stat-value">
              <strong>{completed.length}</strong>
            </div>

            <small className="amp-stat-detail">Final marks calculated</small>
          </div>
        </section>

        <section className="amp-stat amp-stat-gold">
          <div className="amp-stat-icon">
            <Icon name="clock" size={24} />
          </div>

          <div>
            <small>Incomplete</small>

            <div className="amp-stat-value">
              <strong>{incomplete.length}</strong>
            </div>

            <small className="amp-stat-detail">Assessments pending</small>
          </div>
        </section>

        <section className="amp-stat amp-stat-purple">
          <div className="amp-stat-icon">
            <Icon name="target" size={24} />
          </div>

          <div>
            <small>Average coverage</small>

            <div className="amp-stat-value">
              <strong>{overallCoverage}</strong>
              <span>%</span>
            </div>

            <small className="amp-stat-detail">Across the whole class</small>
          </div>
        </section>
      </div>

      {/* CLASS ASSESSMENT PROGRESS */}

      <section className="amp-progress-panel">
        <div className="amp-progress-top">
          <div className="amp-progress-title">
            <div className="amp-progress-icon">
              <Icon name="target" size={23} />
            </div>

            <div>
              <h3>Assessment completion</h3>

              <p>
                {completed.length} of {pupils.length} pupils have a final
                assessment mark.
              </p>
            </div>
          </div>

          <strong>{completionRate}%</strong>
        </div>

        <div
          className="amp-progress-track"
          role="progressbar"
          aria-label="Class assessment completion"
          aria-valuenow={completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            style={{
              width: `${completionRate}%`,
            }}
          />
        </div>
      </section>

      {/* DIGITAL GRADEBOOK */}

      <section className="amp-gradebook">
        <div className="amp-gradebook-heading">
          <div className="amp-gradebook-title">
            <div className="amp-book-icon">
              <Icon name="table" size={25} />
            </div>

            <div>
              <h2>{schoolClass ? schoolClass.name : "Class gradebook"}</h2>

              <p>
                {term} · {activeCriteria.length} criteria ·{" "}
                {Number(totalWeight.toFixed(4))}/20
              </p>
            </div>
          </div>

          <div className="amp-pupil-count">
            <Icon name="users" size={17} />
            {pupils.length} pupils
          </div>
        </div>

        {/* SEARCH AND SORT */}

        <div className="amp-toolbar">
          <div className="amp-search">
            <Icon name="search" size={20} />

            <input
              type="search"
              aria-label="Search pupils"
              placeholder="Search for a pupil..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="amp-select-wrap">
            <Icon name="sort" size={19} />

            <select
              aria-label="Sort pupils"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
            >
              <option value="original">Original order</option>

              <option value="az">Name A–Z</option>

              <option value="za">Name Z–A</option>

              <option value="highest">Highest final mark</option>

              <option value="lowest">Lowest final mark</option>

              <option value="coverage">Highest coverage</option>
            </select>
          </div>
        </div>

        {/* STATUS FILTERS */}

        <div className="amp-filter-row">
          <div className="amp-filters">
            <button
              type="button"
              aria-pressed={status === "all"}
              className={status === "all" ? "amp-filter-active" : ""}
              onClick={() => setStatus("all")}
            >
              All
              <span>{pupils.length}</span>
            </button>

            <button
              type="button"
              aria-pressed={status === "complete"}
              className={
                status === "complete"
                  ? "amp-filter-active amp-filter-green"
                  : ""
              }
              onClick={() => setStatus("complete")}
            >
              Completed
              <span>{completed.length}</span>
            </button>

            <button
              type="button"
              aria-pressed={status === "incomplete"}
              className={
                status === "incomplete"
                  ? "amp-filter-active amp-filter-gold"
                  : ""
              }
              onClick={() => setStatus("incomplete")}
            >
              Incomplete
              <span>{incomplete.length}</span>
            </button>
          </div>

          <small className="amp-visible-count">
            {visibleRows.length} of {pupils.length} pupils
          </small>
        </div>

        {/* HORIZONTAL SCROLL INFORMATION */}

        <div className="amp-table-hint">
          <Icon name="info" size={15} />
          Scroll horizontally to view all criteria and marks.
        </div>

        {/* MARKS TABLE */}

        <div
          className="amp-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Assessment marks table"
        >
          <table className="amp-table">
            <thead>
              <tr>
                <th scope="col" className="amp-pupil-column">
                  <div className="amp-pupil-heading">
                    <Icon name="users" size={19} />
                    Pupil
                  </div>
                </th>

                {activeCriteria.map((criterion, index) => {
                  const visual = criterionVisual(criterion, index);

                  return (
                    <th
                      key={criterion.id}
                      scope="col"
                      className={`amp-criterion-heading amp-color-${visual.color}`}
                    >
                      <div className="amp-th-icon">
                        <Icon name={visual.icon} size={22} />
                      </div>

                      <strong>{criterion.name}</strong>

                      <small>/{criterion.weight}</small>
                    </th>
                  );
                })}

                <th
                  scope="col"
                  className="amp-result-heading amp-provisional-heading"
                >
                  <div className="amp-th-icon">
                    <Icon name="clock" size={22} />
                  </div>

                  <strong>Provisional</strong>
                  <small>/20</small>
                </th>

                <th
                  scope="col"
                  className="amp-result-heading amp-final-heading"
                >
                  <div className="amp-th-icon">
                    <Icon name="check" size={22} />
                  </div>

                  <strong>Final mark</strong>
                  <small>/20</small>
                </th>

                <th scope="col" className="amp-coverage-heading">
                  <div className="amp-th-icon">
                    <Icon name="target" size={22} />
                  </div>

                  <strong>Coverage</strong>
                  <small>Assessed criteria (weighted)</small>
                </th>

                <th scope="col" className="amp-status-heading">
                  <div className="amp-th-icon">
                    <Icon name="clipboard" size={22} />
                  </div>

                  <strong>Status</strong>
                </th>
              </tr>
            </thead>

            <tbody>
              {visibleRows.map(({ pupil, result }) => {
                const avatar = avatarColor(pupil.id);

                return (
                  <tr
                    key={pupil.id}
                    className={
                      result.complete
                        ? "amp-row-complete"
                        : "amp-row-incomplete"
                    }
                  >
                    {/* FIXED PUPIL COLUMN */}

                    <th scope="row" className="amp-pupil-column">
                      <div className="amp-pupil">
                        <div
                          className="amp-avatar"
                          style={{
                            background: avatar.bg,
                            color: avatar.color,
                          }}
                        >
                          {initials(pupil.name)}
                        </div>

                        <strong>{pupil.name}</strong>
                      </div>
                    </th>

                    {/* INDIVIDUAL CRITERION MARKS */}

                    {activeCriteria.map((criterion) => {
                      const mark = criterionMark(pupil, criterion);

                      return (
                        <td key={criterion.id}>
                          <span
                            className={
                              mark === "—"
                                ? "amp-mark-empty"
                                : "amp-criterion-mark"
                            }
                          >
                            {mark}
                          </span>
                        </td>
                      );
                    })}

                    {/* PROVISIONAL ASSESSMENT */}

                    <td className="amp-provisional-cell">
                      <span
                        className={
                          result.provisional === "—"
                            ? "amp-mark-empty"
                            : "amp-provisional-value"
                        }
                      >
                        {result.provisional}
                      </span>
                    </td>

                    {/* FINAL ASSESSMENT */}

                    <td className="amp-final-cell">
                      {result.complete ? (
                        <strong className="amp-final-value">
                          {result.final}
                        </strong>
                      ) : (
                        <span className="amp-mark-empty">—</span>
                      )}
                    </td>

                    {/* COVERAGE */}

                    <td className="amp-coverage-cell">
                      <div className="amp-coverage-label">
                        <strong>{result.coverage}%</strong>

                        <small>
                          {result.assessedCount}/{activeCriteria.length}
                        </small>
                      </div>

                      <div
                        className="amp-coverage-track"
                        role="progressbar"
                        aria-label={`${pupil.name}: assessment coverage`}
                        aria-valuenow={result.coverage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={
                            result.complete
                              ? "amp-coverage-complete"
                              : "amp-coverage-incomplete"
                          }
                          style={{
                            width: `${result.coverage}%`,
                          }}
                        />
                      </div>
                    </td>

                    {/* ASSESSMENT STATUS */}

                    <td>
                      <span
                        className={
                          result.complete
                            ? "amp-status amp-complete"
                            : "amp-status amp-incomplete"
                        }
                      >
                        <Icon
                          name={result.complete ? "check" : "clock"}
                          size={15}
                        />

                        {result.complete ? "Calculated" : "Incomplete"}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {!visibleRows.length && (
                <tr>
                  <td
                    colSpan={activeCriteria.length + 5}
                    className="amp-empty-cell"
                  >
                    <div className="amp-empty">
                      <div className="amp-empty-icon">
                        <Icon
                          name={pupils.length ? "search" : "users"}
                          size={32}
                        />
                      </div>

                      <h3>
                        {pupils.length
                          ? "No matching pupils"
                          : "No pupils available"}
                      </h3>

                      <p>
                        {pupils.length
                          ? "Try another search or reset the filters."
                          : "Add pupils to the selected class to begin assessment."}
                      </p>

                      {pupils.length > 0 && (
                        <button type="button" onClick={resetFilters}>
                          Reset filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* TABLE LEGEND */}

        <div className="amp-table-footer">
          <div className="amp-legend">
            <span>
              <i className="amp-legend-blue" />
              Provisional mark
            </span>

            <span>
              <i className="amp-legend-green" />
              Final mark
            </span>

            <span>
              <i className="amp-legend-gold" />
              Incomplete
            </span>
          </div>

          <small>Marks are calculated automatically</small>
        </div>
      </section>

      {/* MARK INTERPRETATION */}

      <section className="amp-explanation">
        <div className="amp-explanation-icon">
          <Icon name="info" size={23} />
        </div>

        <div>
          <h3>Understanding your gradebook</h3>

          <ul>
            <li>
              Provisional marks reflect assessed criteria only and are scaled to
              20.
            </li>

            <li>
              Final marks require observations for every active criterion, with
              a combined maximum of 20 marks.
            </li>

            <li>
              The class average includes completed final marks only, not
              incomplete assessments.
            </li>

            <li>
              A dash (—) indicates that a mark is not yet available. It is not a
              zero.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

// ==========================================
// PREMIUM GRADEBOOK DESIGN
// ==========================================

const marksCSS = `

.amp-container {
  min-width: 0;
  color: #263a55;
}

.amp-container * {
  box-sizing: border-box;
}

.amp-container h2,
.amp-container h3,
.amp-container p {
  margin: 0;
}

.amp-container button,
.amp-container input,
.amp-container select {
  font: inherit;
}

.amp-container button:focus-visible,
.amp-container input:focus-visible,
.amp-container select:focus-visible,
.amp-table-scroll:focus-visible {
  outline: 3px solid #9abbe9;
  outline-offset: 3px;
}

/* STATISTICS */

.amp-stats {
  display: grid;
  grid-template-columns: repeat(4,minmax(0,1fr));
  gap: 12px;
  margin: 0 0 18px;
}

.amp-stat {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0;
  padding: 17px 13px;
  border: 1px solid #e0e7ef;
  border-radius: 17px;
  background: white;
}

.amp-stat > div:last-child {
  min-width: 0;
}

.amp-stat-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  flex-shrink: 0;
}

.amp-stat small {
  display: block;
  color: #71819a;
  font-size: 11px;
  line-height: 1.5;
}

.amp-stat-value {
  display: flex;
  align-items: baseline;
  gap: 3px;
  margin: 5px 0;
}

.amp-stat-value strong {
  font-size: clamp(23px,2.8vw,30px);
  line-height: 1.2;
  letter-spacing: -.7px;
  font-variant-numeric: tabular-nums;
}

.amp-stat-value > span {
  color: #8b98ac;
  font-size: 11px;
  font-weight: 600;
}

.amp-stat .amp-stat-detail {
  font-size: 10px;
  color: #91a0b3;
}

.amp-stat-blue {
  background: linear-gradient(145deg,#eff4ff,#fff);
  border-color: #dfe7f6;
}

.amp-stat-blue .amp-stat-icon {
  color: #4974bb;
  background: #e2ecfd;
}

.amp-stat-blue strong {
  color: #4974bb;
}

.amp-stat-green {
  background: linear-gradient(145deg,#edf9f2,#fff);
  border-color: #dcece3;
}

.amp-stat-green .amp-stat-icon {
  background: #def3e7;
  color: #2a8961;
}

.amp-stat-green strong {
  color: #2a8961;
}

.amp-stat-gold {
  background: linear-gradient(145deg,#fff7e7,#fff);
  border-color: #f1e6cd;
}

.amp-stat-gold .amp-stat-icon {
  background: #ffedce;
  color: #b18431;
}

.amp-stat-gold strong {
  color: #ad802e;
}

.amp-stat-purple {
  background: linear-gradient(145deg,#f3effb,#fff);
  border-color: #e6dff2;
}

.amp-stat-purple .amp-stat-icon {
  background: #ece4f9;
  color: #8667b7;
}

.amp-stat-purple strong {
  color: #8667b7;
}

/* COMPLETION PROGRESS */

.amp-progress-panel {
  padding: 18px;
  background: white;
  border: 1px solid #e0e7ef;
  border-radius: 17px;
  margin-bottom: 22px;
}

.amp-progress-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
}

.amp-progress-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.amp-progress-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 12px;
  color: #278963;
  background: #e2f4ea;
}

.amp-progress-title h3 {
  color: #304866;
  font-size: 14px;
  margin-bottom: 5px;
}

.amp-progress-title p {
  font-size: 11px;
  line-height: 1.6;
  color: #8090a5;
}

.amp-progress-top > strong {
  color: #278963;
  font-size: 24px;
  font-variant-numeric: tabular-nums;
}

.amp-progress-track {
  height: 9px;
  background: #e8eff3;
  border-radius: 30px;
  overflow: hidden;
}

.amp-progress-track > div {
  height: 100%;
  border-radius: 30px;
  background: linear-gradient(
    90deg,
    #4e82c5,
    #35ac81
  );
  transition: width .25s ease;
}

/* GRADEBOOK */

.amp-gradebook {
  border: 1px solid #dfe7f0;
  border-radius: 20px;
  background: white;
  min-width: 0;
  box-shadow: 0 6px 24px #192b4506;
}

.amp-gradebook-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 21px 19px 17px;
}

.amp-gradebook-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.amp-book-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #e6eefc;
  color: #4774b3;
}

.amp-gradebook-title h2 {
  color: #263b59;
  font-size: 21px;
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}

.amp-gradebook-title p {
  color: #8290a5;
  font-size: 11px;
}

.amp-pupil-count {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  background: #f1f5fb;
  border: 1px solid #e2e9f4;
  color: #627ba1;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 650;
}

/* SEARCH AND SORT */

.amp-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 19px 15px;
}

.amp-search,
.amp-select-wrap {
  display: flex;
  align-items: center;
  gap: 9px;
  background: #f7f9fc;
  border: 1px solid #dfe7ef;
  border-radius: 11px;
  padding: 0 12px;
  color: #8296b0;
}

.amp-search {
  flex: 1;
  min-width: 160px;
}

.amp-select-wrap {
  min-width: 180px;
  flex: 0 1 220px;
}

.amp-search svg,
.amp-select-wrap svg {
  flex-shrink: 0;
}

.amp-search input,
.amp-select-wrap select {
  width: 100%;
  min-width: 0;
  padding: 12px 4px;
  color: #304866;
  font-size: 13px;
  border: 0;
  margin: 0;
  background: transparent;
}

.amp-select-wrap select {
  font-weight: 600;
}

/* STATUS FILTERS */

.amp-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 0 19px 14px;
}

.amp-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.amp-filters button {
  display: flex;
  align-items: center;
  gap: 7px;
  background: #f5f7fb;
  border: 1px solid #e6ebf2;
  color: #71829b;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 650;
  padding: 9px 11px;
}

.amp-filters button span {
  background: #e9edf5;
  border-radius: 6px;
  padding: 2px 6px;
  font-size: 10px;
}

.amp-filters .amp-filter-active {
  color: #416eaf;
  background: #eaf0ff;
  border-color: #d9e4f8;
}

.amp-filters .amp-filter-active span {
  background: #dbe6fb;
}

.amp-filters .amp-filter-green {
  color: #287c58;
  background: #e6f5ec;
  border-color: #d2eada;
}

.amp-filters .amp-filter-green span {
  background: #cdebd9;
}

.amp-filters .amp-filter-gold {
  color: #a77b28;
  background: #fff2dc;
  border-color: #efdfbf;
}

.amp-filters .amp-filter-gold span {
  background: #f7e5ba;
}

.amp-visible-count {
  color: #8a99ae;
  font-size: 11px;
}

.amp-table-hint {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 18px;
  color: #8292a9;
  background: #f8fafd;
  border-top: 1px solid #edf1f5;
  font-size: 11px;
  line-height: 1.6;
}

.amp-table-hint svg {
  flex-shrink: 0;
}

/* SCROLLABLE TABLE */

.amp-table-scroll {
  width: 100%;
  max-width: 100%;
  max-height: 570px;
  overflow: auto;
  border-top: 1px solid #dde5ef;
  border-bottom: 1px solid #e1e7f0;
  scrollbar-width: thin;
  scrollbar-color: #bfcde1 #f0f4f8;
}

.amp-container .amp-table {
  width: max-content;
  min-width: 100%;
  border-spacing: 0;
  border-collapse: separate;
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

.amp-table th,
.amp-table td {
  padding: 13px 11px;
  border-right: 1px solid #edf1f5;
  border-bottom: 1px solid #e7edf4;
  text-align: center;
  vertical-align: middle;
  min-width: 95px;
}

.amp-table thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  background: #eef3fb;
  color: #4f6b96;
  white-space: normal;
  min-width: 111px;
  height: 110px;
  font-weight: 700;
  border-bottom: 1px solid #dce4ef;
}

.amp-table thead th strong {
  display: block;
  font-size: 11px;
  line-height: 1.5;
  max-width: 120px;
  margin: 0 auto;
  overflow-wrap: anywhere;
}

.amp-table thead th small {
  display: block;
  color: inherit;
  opacity: .8;
  font-size: 10px;
  font-weight: 600;
  margin-top: 5px;
}

.amp-th-icon {
  display: grid;
  place-items: center;
  width: 35px;
  height: 35px;
  border-radius: 10px;
  margin: 0 auto 7px;
}

/* COLOURED CRITERION HEADINGS */

.amp-table thead .amp-color-blue {
  background: #edf2ff;
  color: #4c72b0;
}

.amp-color-blue .amp-th-icon {
  background: #dfe8fd;
}

.amp-table thead .amp-color-teal {
  background: #e9f7f5;
  color: #328e86;
}

.amp-color-teal .amp-th-icon {
  background: #d8efeb;
}

.amp-table thead .amp-color-purple {
  background: #f3edfc;
  color: #8867b6;
}

.amp-color-purple .amp-th-icon {
  background: #e9dff9;
}

.amp-table thead .amp-color-orange {
  background: #fff4e7;
  color: #ae7b3f;
}

.amp-color-orange .amp-th-icon {
  background: #fae7cd;
}

.amp-table thead .amp-color-green {
  background: #e9f6ee;
  color: #438968;
}

.amp-color-green .amp-th-icon {
  background: #d9eee2;
}

.amp-table thead .amp-color-gold {
  background: #fff6e0;
  color: #a78031;
}

.amp-color-gold .amp-th-icon {
  background: #f9e8ba;
}

.amp-table thead .amp-color-sky {
  background: #e9f4fb;
  color: #528bb3;
}

.amp-color-sky .amp-th-icon {
  background: #d9edf8;
}

/* FIXED PUPIL-NAME COLUMN */

.amp-table .amp-pupil-column {
  position: sticky;
  left: 0;
  z-index: 2;
  min-width: 190px;
  width: 190px;
  max-width: 220px;
  text-align: left;
  background: white;
  white-space: normal;
  box-shadow: 3px 0 5px #192b4506;
  border-right: 2px solid #e4eaf1;
}

.amp-table thead .amp-pupil-column {
  z-index: 5;
  background: #eaf0f8;
  color: #47658d;
}

.amp-pupil-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-left: 5px;
  font-size: 13px;
}

.amp-pupil {
  display: flex;
  align-items: center;
  gap: 10px;
  line-height: 1.5;
}

.amp-avatar {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 11px;
  font-size: 11px;
  font-weight: 800;
}

.amp-pupil strong {
  color: #344b6b;
  min-width: 0;
  font-size: 12px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

/* ROWS */

.amp-table tbody tr:nth-child(odd) {
  background: #ffffff;
}

.amp-table tbody tr:nth-child(even) {
  background: #f9fbfd;
}

.amp-table tbody tr:nth-child(even) .amp-pupil-column {
  background: #f9fbfd;
}

.amp-table tbody tr:hover {
  background: #f1f6ff;
}

.amp-table tbody tr:hover .amp-pupil-column {
  background: #f1f6ff;
}

.amp-table tbody tr:last-child td,
.amp-table tbody tr:last-child th {
  border-bottom: 0;
}

/* MARKS */

.amp-criterion-mark {
  color: #405675;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.amp-mark-empty {
  color: #abb7c8;
  font-size: 16px;
}

.amp-table thead .amp-provisional-heading {
  background: #e9effc;
  color: #5879af;
  min-width: 112px;
}

.amp-provisional-heading .amp-th-icon {
  background: #dce6fa;
}

.amp-table thead .amp-final-heading {
  background: #e1f3e9;
  color: #2d8761;
  min-width: 112px;
}

.amp-final-heading .amp-th-icon {
  background: #cdebdc;
}

.amp-table .amp-provisional-cell {
  background: #edf3fc90;
}

.amp-provisional-value {
  color: #466fa7;
  font-size: 14px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.amp-table .amp-final-cell {
  background: #edf8f190;
}

.amp-final-value {
  display: inline-block;
  min-width: 57px;
  padding: 7px 9px;
  color: #27865d;
  background: #e0f3e8;
  border: 1px solid #cce9d6;
  border-radius: 9px;
  font-size: 15px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

/* COVERAGE */

.amp-table thead .amp-coverage-heading {
  background: #f0edfa;
  color: #8063ad;
  min-width: 120px;
}

.amp-coverage-heading .amp-th-icon {
  background: #e7dff6;
}

.amp-table .amp-coverage-cell {
  min-width: 120px;
}

.amp-coverage-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  margin-bottom: 7px;
}

.amp-coverage-label strong {
  color: #617996;
  font-size: 11px;
}

.amp-coverage-label small {
  color: #91a0b4;
  font-size: 9px;
}

.amp-coverage-track {
  height: 6px;
  background: #e5ebf3;
  border-radius: 10px;
  overflow: hidden;
}

.amp-coverage-track > div {
  height: 100%;
  border-radius: 10px;
}

.amp-coverage-complete {
  background: #42a980;
}

.amp-coverage-incomplete {
  background: #dfb361;
}

/* STATUS */

.amp-table thead .amp-status-heading {
  min-width: 125px;
  background: #eff2f7;
  color: #71839b;
}

.amp-status-heading .amp-th-icon {
  background: #e3e9f1;
}

.amp-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 9px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 650;
  white-space: nowrap;
}

.amp-complete {
  background: #e5f5eb;
  color: #28865e;
}

.amp-incomplete {
  color: #a68037;
  background: #fff2dc;
}

/* EMPTY STATE */

.amp-table .amp-empty-cell {
  padding: 0;
  text-align: left;
}

.amp-empty {
  position: sticky;
  left: 0;
  width: min(100vw - 70px,320px);
  padding: 30px 19px;
  text-align: center;
}

.amp-empty-icon {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  margin: 0 auto 15px;
  background: #edf3fb;
  color: #7694bf;
  border-radius: 20px;
}

.amp-empty h3 {
  color: #486187;
  font-size: 16px;
  margin-bottom: 8px;
}

.amp-empty p {
  color: #8a99ae;
  font-size: 12px;
  line-height: 1.7;
}

.amp-empty button {
  border: 1px solid #dce6f4;
  color: #476d9f;
  background: #edf3fc;
  border-radius: 9px;
  padding: 9px 14px;
  margin-top: 13px;
  font-size: 12px;
}

/* TABLE FOOTER */

.amp-table-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 13px;
  padding: 15px 19px;
}

.amp-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 13px;
}

.amp-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #8392a7;
  font-size: 10px;
}

.amp-legend i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.amp-legend-blue {
  background: #6d94cb;
}

.amp-legend-green {
  background: #4aaf86;
}

.amp-legend-gold {
  background: #dcb267;
}

.amp-table-footer > small {
  font-size: 10px;
  color: #93a0b3;
}

/* EXPLANATION */

.amp-explanation {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  background: #f0f5fc;
  border: 1px solid #dfe8f5;
  border-radius: 15px;
  padding: 17px;
  margin-top: 19px;
}

.amp-explanation-icon {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 11px;
  background: #e0eafa;
  color: #6081b4;
}

.amp-explanation h3 {
  font-size: 14px;
  color: #4a668c;
  margin-bottom: 7px;
}

.amp-explanation ul {
  margin: 0;
  padding-left: 16px;
  color: #74869e;
  font-size: 11px;
  line-height: 1.9;
}

/* TABLET */

@media(max-width:1050px) {
  .amp-stat {
    padding: 14px 10px;
    gap: 7px;
  }

  .amp-stat-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
  }

  .amp-stat-icon svg {
    width: 20px;
    height: 20px;
  }
}

@media(max-width:850px) {
  .amp-stats {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }

  .amp-stat-value strong {
    font-size: 28px;
  }
}

/* MOBILE */

@media(max-width:600px) {
  .amp-stats {
    gap: 9px;
  }

  .amp-stat {
    padding: 12px 9px;
    border-radius: 14px;
  }

  .amp-stat small {
    font-size: 10px;
  }

  .amp-stat .amp-stat-detail {
    font-size: 9px;
  }

  .amp-stat-value strong {
    font-size: 25px;
  }

  .amp-gradebook {
    border-radius: 16px;
  }

  .amp-gradebook-heading {
    padding: 16px 13px;
  }

  .amp-gradebook-title h2 {
    font-size: 19px;
  }

  .amp-book-icon {
    width: 41px;
    height: 41px;
  }

  .amp-toolbar {
    margin: 0 13px 13px;
  }

  .amp-search,
  .amp-select-wrap {
    min-width: 100%;
  }

  .amp-filter-row {
    padding: 0 13px 12px;
    gap: 11px;
  }

  .amp-filters {
    gap: 5px;
  }

  .amp-filters button {
    padding: 8px 7px;
    gap: 4px;
    font-size: 10px;
  }

  .amp-table-scroll {
    max-height: 62vh;
  }

  .amp-table .amp-pupil-column {
    min-width: 143px;
    width: 143px;
    max-width: 155px;
    padding: 11px 7px;
  }

  .amp-table thead th {
    min-width: 95px;
    padding: 10px 8px;
  }

  .amp-avatar {
    width: 28px;
    height: 28px;
    border-radius: 9px;
    font-size: 9px;
  }

  .amp-pupil {
    gap: 7px;
  }

  .amp-pupil strong {
    font-size: 11px;
  }

  .amp-table-footer {
    padding: 13px;
  }

  .amp-explanation {
    padding: 13px;
    gap: 9px;
  }

  .amp-progress-panel {
    padding: 15px;
  }

  .amp-progress-top > strong {
    font-size: 21px;
  }
}

@media(prefers-reduced-motion:reduce) {
  .amp-progress-track > div {
    transition: none;
  }
}

`;
