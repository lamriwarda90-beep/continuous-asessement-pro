import React, { useState, useMemo, useRef, useEffect } from "react";
import { DEFAULT_CRITERIA } from "./AssessmentSettings";
import type { Criterion, TermSettings } from "./AssessmentSettings";
type Pupil = {
  id: string;
  name: string;
  records: {
    criterion: string;
    positive: boolean;
    date: string;
    term: string;
  }[];
};
type Props = {
  classes: { id: string; name: string; pupils: Pupil[] }[];
  settings: TermSettings;
  term: string;
};
const terms = ["Term 1", "Term 2", "Term 3"];
const tabs = [
  "Overview",
  "Criteria",
  "Pupil profile",
  "Support",
  "Comparison",
  "Reports",
] as const;
type Tab = (typeof tabs)[number];
const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(2));
const pct = (n: number | null) => (n === null ? "—" : n.toFixed(1) + "%");
const mark = (n: number | null) => (n === null ? "—" : fmt(n) + "/20");
const initials = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase();
function mean(data: (number | null)[]) {
  const nums = data.filter((n): n is number => n !== null);
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
}
function calculate(p: Pupil, criteria: Criterion[], term: string) {
  let earned = 0,
    covered = 0,
    assessed = 0;
  const details = criteria.map((c) => {
    const records = p.records.filter(
      (r) => r.term === term && r.criterion === c.id
    );
    const positive = records.filter((r) => r.positive).length;
    const ratio = records.length ? positive / records.length : null;
    const score = ratio === null ? null : ratio * c.weight;
    if (score !== null) {
      earned += score;
      covered += c.weight;
      assessed++;
    }
    return {
      ...c,
      positive,
      negative: records.length - positive,
      ratio,
      score,
    };
  });
  const weight = criteria.reduce((s, c) => s + c.weight, 0);
  const complete =
    criteria.length > 0 &&
    assessed === criteria.length &&
    Math.abs(weight - 20) < 1e-6;
  return {
    p,
    details,
    assessed,
    complete,
    coverage: weight
      ? complete
        ? 100
        : Math.min(99.99, (covered / weight) * 100)
      : 0,
    provisional: covered ? (earned / covered) * 20 : null,
    final: complete ? earned : null,
  };
}
type Row = ReturnType<typeof calculate>;
const missing = (r: Row) =>
  r.details
    .filter((d) => d.ratio === null)
    .map((d) => d.name)
    .join(", ");
function summary(pupils: Pupil[], criteria: Criterion[], term: string) {
  const rows = pupils.map((p) => calculate(p, criteria, term));
  function scores(key: "final" | "provisional") {
    const values = rows
      .map((r) => r[key])
      .filter((n): n is number => n !== null);
    const n = values.length,
      passed = values.filter((v) => v >= 10).length;
    return {
      n,
      passed,
      failed: n - passed,
      average: mean(values),
      rate: n ? (100 * passed) / n : null,
      high: n ? Math.max(...values) : null,
      low: n ? Math.min(...values) : null,
    };
  }
  return {
    rows,
    total: rows.length,
    coverage: mean(rows.map((r) => r.coverage)) ?? 0,
    final: scores("final"),
    provisional: scores("provisional"),
  };
}
function advice(name: string) {
  const rules: [RegExp, string][] = [
    [
      /speaking|english/i,
      "Give pairs a sentence starter. Let each pupil rehearse a short exchange before speaking to the class.",
    ],
    [
      /participation/i,
      "Give everyone thinking time, then rotate turns after a brief pair discussion.",
    ],
    [
      /homework/i,
      "Model the first item, check instructions and review a short task next lesson.",
    ],
    [
      /behaviour/i,
      "Practise one classroom routine and give specific feedback when pupils follow it.",
    ],
    [
      /copybook/i,
      "Show a model page. Ask pupils to check headings, dates and corrections.",
    ],
    [
      /project|portfolio/i,
      "Set a checkpoint for each stage and share a short checklist before pupils begin.",
    ],
    [
      /classwork/i,
      "Model one example, guide the next and check an independent attempt.",
    ],
  ];
  return (
    rules.find(([pattern]) => pattern.test(name))?.[1] ||
    "Model the task, guide a short practice activity and check progress independently."
  );
}
const paths = {
  Overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Criteria: "M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9",
  "Pupil profile": "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0",
  Support: "M12 21 3 12C-2 4 7 0 12 6c5-6 14-2 9 6ZM8 12h8M12 8v8",
  Comparison: "M3 6h18l-4-4M21 18H3l4 4M7 10v4m5-6v8m5-5v2",
  Reports: "M5 3h10l4 4v14H5z M14 3v6h5M9 13h6m-6 4h4",
  users:
    "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21a6 6 0 0 1 12 0M16 5q7 3 0 7M17 15q5 1 5 6",
  arrow: "M9 5l7 7-7 7",
  up: "M3 18l6-7 4 3 8-10m-7 0h7v7",
  down: "M3 5l6 7 4-3 8 10m-7 0h7v-7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
  cross: "M6 6l12 12M18 6 6 18",
  Statistics: "M3 3v18h18 M8 16v-4m5 4V8m5 8V4",
  target: "M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5M12 12l9-9m-4 0v4h4",
  check: "M21 12a9 9 0 1 1-4-7M8 12l3 3L21 5",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1",
};
type IconName = keyof typeof paths;
function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
const blue = "#456fc2",
  green = "#14816d",
  gold = "#d68a24",
  red = "#c74a62",
  purple = "#7656bd";
function Bar({ value, color = blue }: { value: number; color?: string }) {
  return (
    <span aria-hidden="true" className="an-track">
      <span
        style={{
          width: Math.max(0, Math.min(value, 100)) + "%",
          background: color,
        }}
      />
    </span>
  );
}
function Radar({ row }: { row: Row }) {
  const ds = row.details;
  if (ds.length < 3 || ds.length > 10) return null;
  if (ds.some((d) => d.ratio === null))
    return <p>The radar chart appears once every criterion has evidence.</p>;
  function point(i: number, v: number) {
    const a = (i * 2 * Math.PI) / ds.length - Math.PI / 2;
    return [180 + v * 100 * Math.cos(a), 145 + v * 100 * Math.sin(a)];
  }
  const shape = (v?: number) =>
    ds.map((d, i) => point(i, v ?? d.ratio!).join(",")).join(" ");
  return (
    <svg
      className="an-radar"
      role="img"
      aria-label="Proportion of positive observations by numbered criterion"
      viewBox="0 0 360 290"
    >
      {[1, 0.75, 0.5, 0.25].map((v) => (
        <polygon key={v} points={shape(v)} fill="#f3f7ff" stroke="#cddaf0" />
      ))}
      {ds.map((d, i) => {
        const [x, y] = point(i, 1),
          [a, b] = point(i, 1.22);
        return (
          <g key={d.id}>
            <path d={"M180 145L" + x + " " + y} stroke="#cddaf0" />
            <text
              x={a}
              y={b + 5}
              textAnchor="middle"
              fill="#244575"
              fontWeight="bold"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      <polygon
        points={shape()}
        stroke={purple}
        strokeWidth={2}
        fill={purple}
        fillOpacity={0.2}
      />
      {ds.map((d, i) => {
        const [x, y] = point(i, d.ratio!);
        return (
          <circle key={d.id} cx={x} cy={y} r={4} fill={purple}>
            <title>{d.name + " · " + pct(d.ratio! * 100)}</title>
          </circle>
        );
      })}
    </svg>
  );
}
function Compare({
  title,
  items,
  choose,
}: {
  title: string;
  items: { name: string; id: string; s: ReturnType<typeof summary> }[];
  choose?: (id: string) => void;
}) {
  return (
    <section className="an-box">
      <h2>{title}</h2>
      <div className="an-scroll" role="region" aria-label={title} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {[
                choose ? "Class" : "Term",
                "Pupils",
                "Provisional /20",
                "Final /20",
                "Provisional pass",
                "Final pass",
                "Coverage",
                "Completed",
              ].map((x) => (
                <th scope="col" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map(({ id, name, s }) => (
              <tr key={id}>
                <th scope="row">
                  {choose ? (
                    <button onClick={() => choose(id)}>
                      {name}
                      <Icon name="arrow" />
                    </button>
                  ) : (
                    name
                  )}
                </th>
                <td>{s.total}</td>
                {[s.provisional, s.final].map((m, i) => (
                  <td key={i}>
                    <b>{fmt(m.average)}</b> · {m.n} pupils
                    <Bar
                      value={(m.average ?? 0) * 5}
                      color={i ? green : blue}
                    />
                  </td>
                ))}
                <td>{pct(s.provisional.rate)}</td>
                <td>{pct(s.final.rate)}</td>
                <td>
                  {pct(s.coverage)}
                  <Bar value={s.coverage} color={purple} />
                </td>
                <td>
                  {s.final.n}/{s.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export default function Analytics({ classes, term, settings }: Props) {
  const [classId, setClassId] = useState("");
  const [pupilId, setPupilId] = useState("");
  const [tab, setTab] = useState<Tab>("Overview");
  const [mode, setMode] = useState<"provisional" | "final">("provisional");
  const [detail, setDetail] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [criterion, setCriterion] = useState("");
  const [limit, setLimit] = useState(50);
  const [info, setInfo] = useState({
    "Teacher’s name": "",
    School: "",
    "Academic year": "",
  });
  const panel = useRef<HTMLDivElement>(null);
  const group = classes.find((c) => c.id === classId) || classes[0];
  const active = (t: string) =>
    (settings?.[t] || DEFAULT_CRITERIA).filter((c) => !c.archived);
  const criteria = useMemo(
    () => (settings?.[term] || DEFAULT_CRITERIA).filter((c) => !c.archived),
    [term, settings]
  );
  const stats = useMemo(
    () => summary(group?.pupils || [], criteria, term),
    [group, criteria, term]
  );
  const records = useMemo(() => {
    const names = new Map(criteria.map((c) => [c.id, c.name] as const));
    const list: {
      p: Pupil;
      date: string;
      positive: boolean;
      criterion: string;
      name: string;
    }[] = [];
    stats.rows.forEach(({ p }) =>
      p.records.forEach((r) => {
        if (r.term === term && names.has(r.criterion))
          list.push({ ...r, p, name: names.get(r.criterion)! });
      })
    );
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [stats, criteria, term]);
  function reset() {
    setQuery("");
    setKind("All");
    setCriterion("");
    setLimit(50);
    setDetail("");
  }
  useEffect(() => {
    reset();
  }, [term, group?.id]);
  useEffect(() => {
    if (detail) {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    }
  }, [detail]);
  function go(next: Tab) {
    reset();
    setTab(next);
  }
  function profile(id: string) {
    go("Pupil profile");
    setPupilId(id);
    window.scrollTo(0, 0);
  }
  function explore(key: string, c = "") {
    go("Overview");
    setDetail(key);
    setCriterion(c);
  }
  function choose(id: string) {
    setClassId(id);
    setPupilId("");
    reset();
  }
  const { total, rows, provisional, final } = stats;
  const selected = rows.find((r) => r.p.id === pupilId) || rows[0];
  const current = stats[mode];
  const ranked = rows
    .filter((r) => r[mode] !== null)
    .sort((a, b) => b[mode]! - a[mode]!);
  const pending = rows
    .filter((r) => !r.complete)
    .sort((a, b) => a.coverage - b.coverage);
  const support = rows.filter((r) => r.final !== null && r.final < 10);
  const early = pending.filter(
    (r) => r.provisional !== null && r.provisional < 10
  );
  const positives = records.filter((r) => r.positive).length;
  const breakdown = criteria.map((c, i) => {
    const ratios = rows
      .map((r) => r.details[i].ratio)
      .filter((v): v is number => v !== null);
    const avg = mean(ratios);
    return {
      ...c,
      n: ratios.length,
      rate: avg === null ? null : avg * 100,
      score: avg === null ? null : avg * c.weight,
    };
  });
  const ordered = breakdown
    .filter((c) => c.rate !== null)
    .sort((a, b) => a.rate! - b.rate!);
  const weak = ordered.filter((c) => c.rate! < 60);
  const best = ordered[ordered.length - 1],
    lowest = ordered[0];
  const findings = ordered.length ? (
    [
      ...(best.rate === lowest.rate
        ? [["Assessed", best] as const]
        : [["Highest", best] as const, ["Lowest", lowest] as const]),
    ].map(([label, item]) => (
      <p key={label}>
        <strong>
          {label} positive rate · {pct(item.rate)}
        </strong>
        <br />
        {ordered
          .filter((c) => c.rate === item.rate)
          .map((c) => c.name + " (" + c.n + " assessed)")
          .join(", ")}
      </p>
    ))
  ) : (
    <p>No active criteria have observations yet.</p>
  );
  const plan = weak.map((c) => (
    <p className="an-advice" key={c.id}>
      <strong>
        {c.name} · {pct(c.rate)}
      </strong>
      <br />
      {advice(c.name)}
    </p>
  ));
  const matches = (p: Pupil) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase());
  const search = (
    <input
      type="search"
      aria-label="Search for a pupil"
      placeholder="Search for a pupil…"
      value={query}
      onChange={(e) => {
        setQuery(e.target.value);
        setLimit(50);
      }}
    />
  );
  function list(data: Row[], gaps = false, ranking = false) {
    const filtered = data.filter((r) => matches(r.p));
    return filtered.length ? (
      filtered.map((r) => {
        const score = tab === "Support" ? r.final ?? r.provisional : r[mode];
        return (
          <button
            className="an-row"
            key={r.p.id}
            onClick={() => profile(r.p.id)}
          >
            <span className="an-avatar">
              {ranking
                ? "#" + (ranked.findIndex((x) => x[mode] === r[mode]) + 1)
                : initials(r.p.name)}
            </span>
            <span className="an-grow">
              <b>{r.p.name}</b>
              <small>
                {r.complete
                  ? "Complete"
                  : r.assessed
                  ? "In progress"
                  : "No evidence"}{" "}
                · {pct(r.coverage)} coverage
              </small>
              {gaps && (
                <>
                  <Bar value={r.coverage} />
                  <small>
                    {r.assessed}/{criteria.length} assessed ·{" "}
                    {missing(r)
                      ? "Missing " + missing(r)
                      : r.complete
                      ? "All assessed"
                      : "Check criteria weights"}
                  </small>
                </>
              )}
            </span>
            <b>{mark(score)}</b>
            <Icon name="arrow" />
          </button>
        );
      })
    ) : (
      <p>{query ? "No matching pupils." : "No pupils in this group."}</p>
    );
  }
  function evidence(person?: Pupil) {
    const filtered = records.filter((r) =>
      person
        ? r.p.id === person.id
        : matches(r.p) &&
          (!criterion || criterion === r.criterion) &&
          (kind === "All" || (kind === "Positive") === r.positive)
    );
    return (
      <>
        {!person && (
          <div className="an-inline">
            <select
              aria-label="Observation type"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setLimit(50);
              }}
            >
              {["All", "Positive", "Negative"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <select
              aria-label="Criterion"
              value={criterion}
              onChange={(e) => {
                setCriterion(e.target.value);
                setLimit(50);
              }}
            >
              <option value="">All active criteria</option>
              {criteria.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <p>
          {filtered.length} observations ·{" "}
          {filtered.filter((r) => r.positive).length} positive ·{" "}
          {filtered.filter((r) => !r.positive).length} negative
        </p>
        {filtered.slice(0, limit).map((r, i) => {
          const inner = (
            <>
              <span
                className={"an-avatar " + (r.positive ? "an-good" : "an-bad")}
              >
                <Icon name={r.positive ? "check" : "cross"} />
              </span>
              <span className="an-grow">
                <b>{person ? r.name : r.p.name}</b>
                <small>
                  {person ? "" : r.name + " · "}
                  {r.positive ? "Positive" : "Negative"} ·{" "}
                  {new Date(r.date).toLocaleString("en-GB")}
                </small>
              </span>
            </>
          );
          return person ? (
            <div className="an-row" key={i}>
              {inner}
            </div>
          ) : (
            <button className="an-row" key={i} onClick={() => profile(r.p.id)}>
              {inner}
              <Icon name="arrow" />
            </button>
          );
        })}
        {filtered.length > limit && (
          <button onClick={() => setLimit((n) => n + 50)}>
            Show more observations
          </button>
        )}
      </>
    );
  }
  const cards: [string, IconName, string, string | number, string, string][] = [
    [
      "average",
      "Statistics",
      "Class average",
      mark(current.average),
      current.n + " pupils included",
      blue,
    ],
    [
      "success",
      "target",
      "Success rate",
      pct(current.rate),
      current.passed + " at or above 10/20",
      green,
    ],
    [
      "coverage",
      "check",
      "Coverage",
      pct(stats.coverage),
      "Weighted criteria",
      purple,
    ],
    [
      "incomplete",
      "clock",
      "Incomplete",
      pending.length,
      "Awaiting evidence",
      gold,
    ],
    [
      "pupils",
      "users",
      "Registered pupils",
      total,
      provisional.n + " with evidence",
      blue,
    ],
    [
      "records",
      "Reports",
      "Observations",
      records.length,
      positives + " positive · " + (records.length - positives) + " negative",
      purple,
    ],
    ["high", "up", "Highest mark", mark(current.high), "Highest first", green],
    ["low", "down", "Lowest mark", mark(current.low), "Lowest first", red],
  ];
  function details() {
    if (!detail) return null;
    return (
      <div ref={panel} tabIndex={-1} className="an-box an-detail">
        <div className="an-line">
          <h2>
            {cards.find((c) => c[0] === detail)?.[2]} · {mode}
          </h2>
          <button onClick={reset}>
            <Icon name="cross" />
            Close
          </button>
        </div>
        {search}
        {detail === "records" ? (
          evidence()
        ) : detail === "success" ? (
          <>
            <p>
              Provisional {pct(provisional.rate)} ({provisional.n} pupils) ·
              Final {pct(final.rate)} ({final.n} pupils)
            </p>
            <h3>At least 10/20 · {current.passed}</h3>
            {list(ranked.filter((r) => r[mode]! >= 10))}
            <h3>Below 10/20 · {current.failed}</h3>
            {list(ranked.filter((r) => r[mode]! < 10))}
          </>
        ) : detail === "coverage" ? (
          list(
            [...rows].sort((a, b) => a.coverage - b.coverage),
            true
          )
        ) : detail === "incomplete" ? (
          list(pending, true)
        ) : detail === "pupils" ? (
          list(rows)
        ) : (
          <>
            <p>
              Provisional {mark(provisional.average)} ({provisional.n} pupils) ·
              Final {mark(final.average)} ({final.n} pupils)
            </p>
            {list(
              detail === "low" ? [...ranked].reverse() : ranked,
              detail === "low",
              true
            )}
          </>
        )}
      </div>
    );
  }
  function overview() {
    const completion = total ? (100 * final.n) / total : 0;
    const assessed = total ? (100 * provisional.n) / total : 0;
    const bands = [0, 5, 10, 15].map(
      (v, i) =>
        ranked.filter((r) => r[mode]! >= v && (i === 3 || r[mode]! < v + 5))
          .length
    );
    return (
      <>
        <div className="an-line an-mode">
          <div>
            <h2>{mode === "final" ? "Final" : "Provisional"} results</h2>
            <small>
              {mode === "final"
                ? "Fully assessed pupils only"
                : "All pupils with evidence, including completed assessments"}
            </small>
          </div>
          <div className="an-inline">
            {(["provisional", "final"] as const).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => setMode(m)}
              >
                {m === "final" ? "Final" : "Provisional"}
              </button>
            ))}
          </div>
        </div>
        <div className="an-cards">
          {cards.map(([id, icon, label, value, note, color]) => (
            <button
              key={id}
              aria-expanded={detail === id}
              onClick={() => (detail === id ? reset() : explore(id))}
              style={{ borderTopColor: color }}
            >
              <span className="an-inline">
                <i style={{ color, background: color + "17" }}>
                  <Icon name={icon} />
                </i>
                {label}
              </span>
              <strong>{value}</strong>
              <small>{note}</small>
            </button>
          ))}
        </div>
        {details()}
        <div className="an-grid">
          <section className="an-box">
            <h2>Assessment completion</h2>
            <div className="an-donut">
              <div
                style={{
                  background:
                    "conic-gradient(" +
                    green +
                    " " +
                    completion +
                    "%," +
                    gold +
                    " 0 " +
                    assessed +
                    "%,#e6ecf6 0)",
                }}
              >
                <b>{total ? pct(completion) : "—"}</b>
              </div>
              <div>
                {["Completed", "In progress", "No evidence"].map((s, i) => (
                  <div key={s} className="an-line">
                    <span>
                      <i style={{ background: [green, gold, "#b4c1d7"][i] }} />
                      {s}
                    </span>
                    <b>
                      {
                        [
                          final.n,
                          provisional.n - final.n,
                          total - provisional.n,
                        ][i]
                      }
                    </b>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="an-box">
            <h2>Mark distribution</h2>
            {current.n ? (
              <>
                <div className="an-chart">
                  {bands.map((count, i) => (
                    <div key={i}>
                      <b>{count}</b>
                      <span
                        style={{
                          height: (90 * count) / Math.max(1, ...bands) + "px",
                          background: [red, gold, blue, green][i],
                        }}
                      />
                      <small>{["0–<5", "5–<10", "10–<15", "15–20"][i]}</small>
                    </div>
                  ))}
                </div>
                <small>
                  {current.passed} passed · {current.failed} below 10 ·{" "}
                  {total - current.n} without a {mode} mark
                </small>
              </>
            ) : (
              <p>No {mode} marks available for this term.</p>
            )}
          </section>
        </div>
        <section className="an-box">
          <h2>Classroom priorities</h2>
          <div className="an-grid">{findings}</div>
          {lowest && (
            <p className="an-advice">
              <b>{lowest.name}</b> · {advice(lowest.name)}
            </p>
          )}
          <p>
            Below 10/20 · {support.length} final marks and {early.length}{" "}
            provisional marks from incomplete assessments.
          </p>
        </section>
      </>
    );
  }
  function individual() {
    if (!selected)
      return (
        <section className="an-box">
          Add pupils in My Classes to see profiles.
        </section>
      );
    const { p, details: ds } = selected;
    const strengths = ds.filter((d) => d.ratio !== null && d.ratio >= 0.75);
    const needs = ds.filter((d) => d.ratio !== null && d.ratio < 0.6);
    return (
      <>
        <section className="an-box">
          <div className="an-line">
            <h2>Pupil profile</h2>
            <select
              aria-label="Select pupil"
              value={p.id}
              onChange={(e) => {
                setPupilId(e.target.value);
                setLimit(50);
              }}
            >
              {rows.map((r) => (
                <option key={r.p.id} value={r.p.id}>
                  {r.p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="an-grid">
            <div className="an-profile">
              <span className="an-avatar">{initials(p.name)}</span>
              <h2>{p.name}</h2>
              <div className="an-line">
                Provisional<b>{mark(selected.provisional)}</b>
              </div>
              <div className="an-line">
                Final<b>{mark(selected.final)}</b>
              </div>
              <Bar value={selected.coverage} color={purple} />
              <p>
                {pct(selected.coverage)} coverage · {selected.assessed}/
                {ds.length} criteria
              </p>
              <Radar row={selected} />
            </div>
            <div>
              {ds.map((d, i) => (
                <div className="an-entry" key={d.id}>
                  <div className="an-line">
                    <b>
                      {i + 1}. {d.name}
                    </b>
                    <b>
                      {fmt(d.score)}/{d.weight}
                    </b>
                  </div>
                  <Bar value={(d.ratio ?? 0) * 100} color={purple} />
                  <small>
                    {d.ratio === null
                      ? "Not assessed"
                      : d.positive +
                        " positive · " +
                        d.negative +
                        " negative · " +
                        pct(d.ratio * 100)}
                  </small>
                </div>
              ))}
            </div>
          </div>
        </section>
        <div className="an-grid">
          <section className="an-box">
            <h2>Learning profile</h2>
            <h3>Strengths · 75% or more</h3>
            <p>
              {strengths.map((d) => d.name).join(", ") ||
                "No criteria in this range yet."}
            </p>
            <h3>Support · below 60%</h3>
            {needs.length ? (
              needs.map((d) => (
                <p key={d.id}>
                  <b>{d.name}</b> · {advice(d.name)}
                </p>
              ))
            ) : (
              <p>No assessed criteria below 60%.</p>
            )}
            <h3>Missing evidence</h3>
            <p>{missing(selected) || "None"}</p>
          </section>
          <section className="an-box">
            <h2>Term progress</h2>
            {terms.map((t) => {
              const r = calculate(p, active(t), t),
                v = r.final ?? r.provisional;
              return (
                <div className="an-entry" key={t}>
                  <div className="an-line">
                    <b>{t}</b>
                    {mark(v)}
                  </div>
                  <Bar value={(v ?? 0) * 5} color={r.complete ? green : blue} />
                  <small>
                    {r.complete
                      ? "Final"
                      : v === null
                      ? "Not assessed"
                      : "Provisional"}{" "}
                    · {pct(r.coverage)} coverage
                  </small>
                </div>
              );
            })}
          </section>
        </div>
        <section className="an-box">
          <h2>Assessment evidence</h2>
          {evidence(p)}
        </section>
      </>
    );
  }
  function report() {
    const metrics = [
      ["Registered pupils", total],
      ["With evidence", provisional.n],
      ["Completed", final.n],
      ["Incomplete", pending.length],
      ["Provisional average /20", fmt(provisional.average)],
      ["Final average /20", fmt(final.average)],
      ["Provisional success", pct(provisional.rate)],
      ["Final success", pct(final.rate)],
      ["Final marks ≥ 10", final.passed],
      ["Final marks below 10", final.failed],
      ["Weighted coverage", pct(stats.coverage)],
      ["Observations", records.length],
      ["Positive", positives],
      ["Negative", records.length - positives],
    ];
    return (
      <>
        <section className="an-box an-no-print">
          <div className="an-line">
            <h2>Report information</h2>
            <button className="an-main" onClick={() => window.print()}>
              <Icon name="print" />
              Print / Save as PDF
            </button>
          </div>
          <div className="an-fields">
            {(Object.keys(info) as (keyof typeof info)[]).map((k) => (
              <label key={k}>
                {k}
                <input
                  value={info[k]}
                  onChange={(e) => setInfo({ ...info, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </section>
        <article className="an-report an-box">
          <div className="an-letter">
            <b>{info.School || "School __________________"}</b>
            <h1>Pedagogical Assessment Report</h1>
            English · Continuous assessment · {group.name} · {term}
          </div>
          <div className="an-line">
            <span>Teacher · {info["Teacher’s name"] || "____________"}</span>
            <span>Academic year · {info["Academic year"] || "__________"}</span>
            {new Date().toLocaleDateString("en-GB")}
          </div>
          <h2>1. Statistical overview</h2>
          <table>
            <tbody>
              {metrics
                .filter((_, i) => i % 2 === 0)
                .map(([k, v], i) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                    <th>{metrics[2 * i + 1][0]}</th>
                    <td>{metrics[2 * i + 1][1]}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <h2>2. Criteria analysis</h2>
          <table>
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Average</th>
                <th>Positive rate</th>
                <th>Assessed</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>
                    {fmt(c.score)}/{c.weight}
                  </td>
                  <td>{pct(c.rate)}</td>
                  <td>
                    {c.n}/{total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>3. Pedagogical interpretation</h2>
          <p>
            Completed assessments · {final.n} of {total}. Average weighted
            coverage · {pct(stats.coverage)}. The provisional average includes{" "}
            {provisional.n} pupils with evidence. The final average includes{" "}
            {final.n} fully assessed pupils.
          </p>
          {findings}
          <p>
            Below 10/20 · {support.length} final results and {early.length}{" "}
            incomplete assessments with provisional marks.
          </p>
          <h2>4. Suggested remediation plan</h2>
          {plan}
          <p>
            {pending.length > 0 &&
              "Collect evidence for the missing criteria listed below. "}
            Check progress with a short follow-up task and record the outcome.
          </p>
          <h2>5. Assessment completion priorities</h2>
          {pending.length ? (
            <table>
              <thead>
                <tr>
                  <th>Pupil</th>
                  <th>Coverage</th>
                  <th>Missing criteria</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((r) => (
                  <tr key={r.p.id}>
                    <td>{r.p.name}</td>
                    <td>{pct(r.coverage)}</td>
                    <td>{missing(r) || "Check criterion weights"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No incomplete assessments.</p>
          )}
          <h2>6. Assessment methodology</h2>
          <p>
            Each criterion earns its weight multiplied by the proportion of
            positive observations. Provisional marks scale the assessed weights
            to 20. Final marks require evidence for all active criteria with
            weights totalling 20.
          </p>
          <p>
            Each average and success rate includes only pupils with a mark in
            that mode. The pass threshold is 10/20. Coverage measures the share
            of active weights assessed, averaged across all pupils. Criterion
            rates give each assessed pupil equal weight. Archived criteria are
            excluded.
          </p>
          <div className="an-line an-sign">
            <b>Teacher’s signature</b>
            <b>Inspector’s observations</b>
          </div>
        </article>
      </>
    );
  }
  return (
    <div className="an-container">
      <style>{css}</style>
      <div className="an-head an-line an-no-print">
        <div className="an-inline">
          <span className="an-logo">
            <Icon name="Statistics" />
          </span>
          <div>
            <small>CONTINUOUS ASSESSMENT · {term.toUpperCase()}</small>
            <h1>Assessment Analytics</h1>
          </div>
        </div>
        {group && (
          <label>
            Class
            <select
              aria-label="Class"
              value={group.id}
              onChange={(e) => choose(e.target.value)}
            >
              {classes.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!group ? (
        <section className="an-box">
          Add a class in My Classes to start analysing results.
        </section>
      ) : (
        <>
          <div className="an-tabs an-no-print">
            {tabs.map((t) => (
              <button key={t} aria-pressed={t === tab} onClick={() => go(t)}>
                <Icon name={t} />
                {t}
              </button>
            ))}
          </div>
          {!total && <p>No pupils in this class.</p>}
          {(!criteria.length ||
            Math.abs(criteria.reduce((s, c) => s + c.weight, 0) - 20) >=
              1e-6) && (
            <p className="an-advice">
              Check Settings. Active criterion weights must total 20 for final
              marks.
            </p>
          )}
          {tab === "Overview" && overview()}
          {tab === "Criteria" && (
            <section className="an-box">
              <h2>Performance by criterion</h2>
              <p>
                Each assessed pupil contributes equally. Select a criterion to
                see its observations.
              </p>
              {breakdown.map((c) => (
                <div className="an-entry" key={c.id}>
                  <button
                    className="an-row"
                    onClick={() => explore("records", c.id)}
                  >
                    <span className="an-grow">
                      <span className="an-line">
                        <b>{c.name}</b>
                        {fmt(c.score)}/{c.weight}
                      </span>
                      <Bar
                        value={c.rate ?? 0}
                        color={
                          c.rate === null
                            ? blue
                            : c.rate < 60
                            ? red
                            : c.rate < 75
                            ? gold
                            : green
                        }
                      />
                      <small>
                        {c.n}/{total} assessed · {pct(c.rate)} positive
                      </small>
                    </span>
                    <Icon name="arrow" />
                  </button>
                  {c.rate !== null && c.rate < 60 && (
                    <p className="an-advice">{advice(c.name)}</p>
                  )}
                </div>
              ))}
            </section>
          )}
          {tab === "Pupil profile" && individual()}
          {tab === "Support" && (
            <>
              <section className="an-box">
                <h2>Support priorities</h2>
                {search}
                <h3>Final marks below 10/20 · {support.length}</h3>
                {list(support, true)}
                <h3>Early indicators · {early.length}</h3>
                <p>
                  Incomplete assessments with provisional marks below 10/20.
                </p>
                {list(early, true)}
                <details>
                  <summary>
                    All incomplete assessments · {pending.length}
                  </summary>
                  {list(pending, true)}
                </details>
              </section>
              <section className="an-box">
                <h2>Suggested remediation</h2>
                {weak.length ? plan : <p>No assessed criteria below 60%.</p>}
              </section>
            </>
          )}
          {tab === "Comparison" && (
            <>
              <Compare
                title={"Class comparison · " + term}
                items={classes.map((c) => ({
                  id: c.id,
                  name: c.name,
                  s: c === group ? stats : summary(c.pupils, criteria, term),
                }))}
                choose={(id) => {
                  choose(id);
                  go("Overview");
                }}
              />
              <Compare
                title={"Term comparison · " + group.name}
                items={terms.map((t) => ({
                  id: t,
                  name: t,
                  s: t === term ? stats : summary(group.pupils, active(t), t),
                }))}
              />
              <p>
                Check coverage, pupil groups and criteria before comparing
                averages.
              </p>
            </>
          )}
          {tab === "Reports" && report()}
        </>
      )}
    </div>
  );
}
const css = `
.an-container{--ink:#193357;--line:#dfe6ef;--mint:#107c70;color:var(--ink);font:14px/1.5 Inter,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere;container-type:inline-size}
.an-container *{box-sizing:border-box;min-width:0}
.an-container :is(h1,h2,h3,p){margin:0;color:inherit}
.an-container h1{font-size:clamp(21px,3vw,30px);letter-spacing:-.8px;line-height:1.22}
.an-container h2{font-size:19px}
.an-container h3{font-size:16px}
.an-container p,.an-container small{color:#566b83;font-size:13px}
.an-container p{margin:13px 0}
.an-container svg{flex:none}
.an-line,.an-inline,.an-container button{display:flex;align-items:center;gap:9px}
.an-line{justify-content:space-between;flex-wrap:wrap}
.an-inline{flex-wrap:wrap}
.an-container :is(input,select,button){font-family:inherit;font-size:14px;font-weight:600;border:1px solid var(--line);border-radius:11px;padding:10px 13px;color:var(--ink);background:white;min-height:44px;max-width:100%}
.an-container button{justify-content:center;cursor:pointer}
.an-container button:disabled{cursor:default;opacity:.5}
.an-container :focus-visible{outline:3px solid #6796df;outline-offset:1px}
.an-head{padding:21px 23px;background:linear-gradient(110deg,#18365e,#235579 62%,#147c77);border-radius:20px;color:white;position:relative;isolation:isolate;overflow:hidden}
.an-head:after{content:"";width:330px;height:330px;background:repeating-radial-gradient(circle,transparent 0 17px,#ffffff15 18px 19px);position:absolute;right:8%;top:-50px;z-index:-1}
.an-head small{font-size:11px;letter-spacing:1.7px;color:#abf1e0;font-weight:700}
.an-head label{font-weight:600;max-width:100%}
.an-head select{margin-left:6px;width:150px;max-width:70%}
.an-logo,.an-cards i{display:grid;place-items:center;flex:none}
.an-logo{width:54px;height:54px;border:1px solid #ffffff42;background:#ffffff1a;border-radius:16px;margin-right:5px}
.an-logo svg{width:32px;height:32px}
.an-tabs,.an-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
.an-tabs{background:#e9eff7;padding:5px;border-radius:15px;gap:4px}
.an-tabs button{padding:8px 4px;border:0;background:transparent;color:#52647b;font-size:13px}
.an-tabs button[aria-pressed=true]{background:white;color:#195697;box-shadow:0 2px 6px #203b611a}
.an-cards>button,.an-box{background:white;border:1px solid var(--line);border-radius:17px;box-shadow:0 4px 16px #19345006;padding:18px}
.an-cards>button{border-top:3px solid;padding:14px}
.an-cards .an-inline{font-size:12px;font-weight:650}
.an-cards i{width:32px;height:32px;border-radius:10px}
.an-cards strong{display:block;margin:9px 0 2px;font-size:clamp(19px,2.7cqw,26px);letter-spacing:-.55px}
.an-cards>button:nth-child(3) strong{font-size:clamp(16px,2.2cqw,22px)}
.an-cards small{font-size:12px}
.an-track{height:7px;border-radius:10px;background:#edf1f6;margin-top:7px;overflow:hidden}
.an-track div{height:100%;background:var(--mint);border-radius:inherit}
.an-container .an-main{background:#265894;color:white;border-color:#265894}
.an-fields input{display:block;width:100%;margin-top:6px}
.an-fields{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:17px 0}
.an-tabs{grid-template-columns:repeat(6,minmax(0,1fr))}
.an-tabs button{flex-wrap:wrap;gap:6px}
.an-container .an-box{margin:16px 0;min-width:0}
.an-container .an-cards button{display:block;text-align:left}
.an-cards button:is(:hover,[aria-expanded=true]){box-shadow:0 0 0 2px #829ece}
.an-container .an-mode button[aria-pressed=true]{background:#244e88;color:white}
.an-mode button{min-height:44px}
.an-mode .an-inline{gap:4px}
.an-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
.an-grid>.an-box{margin:0}
.an-container .an-track{display:block;margin:8px 0}
.an-track span{display:block;height:100%;border-radius:inherit}
.an-detail{scroll-margin-top:105px}
.an-container input[type=search]{width:100%;margin:15px 0}
.an-container h3{margin:15px 0 5px}
.an-container .an-row{display:flex;align-items:center;text-align:left;gap:12px;width:100%;border:none;border-radius:0;border-bottom:1px solid var(--line);padding:14px 5px}
.an-container button.an-row:hover{background:#f4f8ff}
.an-grow{flex:1}
.an-grow small{display:block;margin-top:4px;font-weight:400}
.an-avatar{background:#e9f0ff;color:#315b99;display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:13px;font-weight:bold}
.an-good{background:#dff5eb;color:#137158}
.an-bad{background:#ffebef;color:#a83048}
.an-container .an-advice{background:#fff5e5;color:#804e12;padding:13px;border-radius:12px}
.an-donut{display:flex;justify-content:space-evenly;align-items:center;gap:15px;margin:27px auto;flex-wrap:wrap}
.an-donut>div:first-child{width:136px;height:136px;border-radius:50%;display:grid;place-items:center}
.an-donut b:only-child{display:grid;place-items:center;width:104px;height:104px;border-radius:50%;background:white;font-size:22px}
.an-donut>div:last-child{min-width:142px;flex:1;max-width:240px}
.an-donut i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px}
.an-donut .an-line,.an-profile .an-line{margin:12px 0}
.an-chart{display:flex;height:154px;gap:8px;margin:12px 0;background:repeating-linear-gradient(to top,transparent 0 29px,#eaf0f7 29px 30px)}
.an-chart>div{display:flex;align-items:center;flex:1;justify-content:end;flex-direction:column;gap:5px}
.an-chart span{width:65%;max-width:55px;border-radius:7px 7px 0 0}
.an-chart small{background:white;width:100%;text-align:center;font-size:12px}
.an-entry{padding:10px 0;border-bottom:1px solid var(--line)}
.an-profile{background:#f4f7ff;border-radius:16px;text-align:center;margin-top:12px;padding:20px}
.an-profile .an-avatar{margin:0 auto 10px;width:62px;height:62px;border-radius:50%;font-size:22px;background:#e7e1fc;color:#6949aa}
.an-radar{width:100%;max-width:390px}
.an-container summary{font-weight:bold;padding:14px 0;cursor:pointer}
.an-scroll{overflow:auto;margin-top:16px}
.an-container table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px}
.an-container :is(th,td){padding:10px 8px;border:0;border-bottom:1px solid var(--line);text-align:left;white-space:normal;line-height:1.4}
.an-container th{background:#edf3fc;color:#24446e}
.an-scroll :is(th,td){white-space:nowrap}
.an-scroll th:first-child{position:sticky;left:0}
.an-report{font:12pt/1.4 "Times New Roman",serif}
.an-letter{text-align:center;border-bottom:2px solid;margin-bottom:12px;padding:10px}
.an-report h1{font-size:23px;margin:5px auto}
.an-report h2{margin:18px 0 8px}
.an-report p{font:inherit;color:inherit}
.an-report table{font-size:11pt}
.an-sign{margin:35px 0 60px}
@container(max-width:890px){.an-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container(max-width:740px){
.an-cards{grid-template-columns:1fr 1fr}
.an-grid,.an-fields{grid-template-columns:1fr}
.an-head,.an-container .an-box{padding:14px}
.an-cards i{width:26px;height:26px}
.an-container .an-cards button{padding:11px}
}
@container(max-width:490px){
.an-logo{display:none}
.an-head label{width:100%}
.an-container .an-tabs button{flex-direction:column;font-size:12px}
.an-container .an-row{gap:6px;font-size:12px}
.an-container .an-row small{font-size:11px}
.an-cards .an-inline{align-items:start;flex-direction:column;font-size:12px}
.an-cards strong{font-size:18px}
.an-report table{table-layout:fixed;font-size:12px}
.an-report :is(th,td){padding:4px}
.an-chart small{font-size:11px}
}
@media print{
@page{size:A4 portrait;margin:15mm}
body:has(.an-report) .app,body:has(.an-report) .app>main{display:block!important;padding:0!important;margin:0!important;max-width:none!important;width:100%!important;background:white!important}
body:has(.an-report) .app>:is(header,nav,footer),body:has(.an-report) .an-no-print{display:none!important}
.an-container{container-type:normal}
.an-container .an-report{border:0;border-radius:0;box-shadow:none;padding:0;margin:0;color:black;font:12pt/1.25 "Times New Roman",serif}
.an-report :is(h1,h2,h3){break-after:avoid}
.an-report :is(tr,p,.an-sign){break-inside:avoid}
.an-report thead{display:table-header-group}
.an-report :is(th,td){border:1px solid #aaa;padding:5px;color:black}
.an-report table{border-collapse:collapse}
.an-report p{margin:7px 0}
}
`;
