import { writeLocalItem } from "./localData";
import React, { useState, useRef } from "react";
import { DEFAULT_CRITERIA } from "./AssessmentSettings";
import type { Criterion, TermSettings } from "./AssessmentSettings";

type Pupil = {
  id: string;
  name: string;
  records: {
    criterion: string;
    positive: boolean;
    term: string;
    date: string;
  }[];
};
type Props = {
  classes: { id: string; name: string; pupils: Pupil[] }[];
  term: string;
  settings?: TermSettings;
};
type Marks = { test: string; exam: string };
type Register = Record<string, Marks>;
const KEY = "assessment-pro-academic-v1";
const terms = ["Term 1", "Term 2", "Term 3"];
const keyFor = (id: string, t: string) => JSON.stringify([id, t]);
const fmt = (x: number | null) => (x === null ? "—" : x.toFixed(2));
const percent = (x: number | null) => (x === null ? "—" : x.toFixed(1) + "%");
const status = (x: number | null) =>
  x === null ? "Incomplete" : x >= 10 ? "Passed" : "Below average";
function mean(values: (number | null)[]) {
  const valid = values.filter((v): v is number => v !== null);
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
}
function mark(s: string) {
  return typeof s === "string" &&
    s.trim() !== "" &&
    Number.isFinite(Number(s)) &&
    Number(s) >= 0 &&
    Number(s) <= 20
    ? Number(s)
    : null;
}
function continuous(p: Pupil, t: string, criteria: Criterion[]) {
  const active = criteria.filter((c) => !c.archived);
  if (
    !active.length ||
    Math.abs(active.reduce((a, c) => a + c.weight, 0) - 20) > 0.000001
  )
    return null;
  let sum = 0;
  for (const c of active) {
    const records = p.records.filter(
      (r) => r.term === t && r.criterion === c.id
    );
    if (!records.length) return null;
    sum +=
      (records.filter((r) => r.positive).length / records.length) * c.weight;
  }
  return sum;
}
function load(): { data: Register; raw: string | null; blocked: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw === null ? {} : JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw Error();
    return { data, raw, blocked: false };
  } catch {
    return { data: {}, raw: null, blocked: true };
  }
}
function csvCell(value: string) {
  const safe = /^\s*[=+@\-\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

const paths = {
  Register: "M3 4h18v16H3z M3 9h18M3 14h18M10 9v11M16 9v11",
  Statistics: "M3 3v18h18 M8 16v-4m5 4V8m5 8V4",
  "Annual results": "M4 5h16v16H4z M4 10h16M8 3v4m8-4v4m-8 8 3 3 5-5",
  Report: "M5 3h10l4 4v14H5z M14 3v6h5M9 13h6m-6 4h4",
  cap: "M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7",
  target: "M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5M12 12l9-9m-4 0v4h4",
  check: "M21 12a9 9 0 1 1-4-7M8 12l3 3L21 5",
  range: "M7 20V4L3 8m4-4 4 4m6-4v16l-4-4m4 4 4-4",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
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
function Bar({
  label,
  value,
  width,
  color,
}: {
  label: string;
  value: string;
  width: number;
  color: string;
}) {
  return (
    <div className="ar-bar">
      <div className="ar-line">
        {label}
        <b>{value}</b>
      </div>
      <div className="ar-track">
        <div style={{ width: width + "%", background: color }} />
      </div>
    </div>
  );
}
const tabs = ["Register", "Statistics", "Annual results", "Report"] as const;
const formula = "[(CA + Test) ÷ 2 + (Exam × 2)] ÷ 3";
export default function AcademicResults({ classes, term, settings }: Props) {
  const [store, setStore] = useState(load);
  const latest = useRef(store);
  const pendingSaves = useRef(0);
  const failed = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [tab, setTab] = useState<(typeof tabs)[number]>("Register");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All results");
  const [sort, setSort] = useState("Class order");
  const [details, setDetails] = useState({
    Teacher: "Lamri Warda",
    School: "Abdelhamid Ben Badis Middle School",
    "Academic year": "2026–2027",
  });
  const group = classes.find((c) => c.id === classId) || classes[0];
  const annual = tab === "Annual results";
  const register = tab === "Register";
  const t = term || terms[0];
  const [editing, setEditing] = useState<{
    key: string;
    average: number | null;
  } | null>(null);

  async function save(data: Register): Promise<boolean> {
    if (failed.current || latest.current.blocked) {
      setError("Saving is blocked. Reopen Academic Results before editing.");
      return false;
    }
    try {
      if (
        pendingSaves.current === 0 &&
        localStorage.getItem(KEY) !== latest.current.raw
      ) {
        throw new Error("The saved register changed.");
      }
      const raw = JSON.stringify(data);
      const next = { raw, data, blocked: false };
      pendingSaves.current++;
      latest.current = next;
      setStore(next);
      setNotice("");
      try {
        await writeLocalItem(KEY, raw);
        if (!failed.current) setError("");
        return !failed.current;
      } finally {
        pendingSaves.current--;
      }
    } catch {
      failed.current = true;
      setError(
        "A save failed. Some displayed changes may not be saved. Reopen Academic Results and verify your marks."
      );
      return false;
    }
  }
  async function clear() {
    if (
      !group ||
      !window.confirm(
        "Clear all test and exam marks for " +
          group.name +
          " · " +
          t +
          "? This includes hidden pupils. Continuous assessment stays unchanged."
      )
    )
      return;
    const next = { ...latest.current.data };
    group.pupils.forEach((p) => delete next[keyFor(p.id, t)]);
    if (await save(next))
      setNotice(
        "Test and exam marks cleared for " + group.name + " · " + t + "."
      );
  }
  function result(p: Pupil, period: string) {
    const key = keyFor(p.id, period);
    const saved = store.data[key];
    const test = typeof saved?.test === "string" ? saved.test : "";
    const exam = typeof saved?.exam === "string" ? saved.exam : "";
    const ca = continuous(p, period, settings?.[period] || DEFAULT_CRITERIA);
    const a = mark(test),
      b = mark(exam);
    const average =
      ca === null || a === null || b === null
        ? null
        : ((ca + a) / 2 + b * 2) / 3;
    return { key, ca, test, exam, average };
  }
  const rows = (group?.pupils || []).map((p, i) => {
    const current = result(p, t);
    const scores = annual
      ? terms.map((period) => result(p, period).average)
      : [];
    const average = annual
      ? scores.includes(null)
        ? null
        : mean(scores)
      : current.average;
    return {
      ...current,
      p,
      i,
      average,
      scores,
      orderValue:
        register && editing?.key === current.key ? editing.average : average,
    };
  });
  const done = rows.filter((r) => r.average !== null);
  const values = done.map((r) => r.average!);
  const avg = mean(values);
  const high = values.length ? Math.max(...values) : null;
  const low = values.length ? Math.min(...values) : null;
  const passed = values.filter((v) => v >= 10).length;
  const support = done
    .filter((r) => r.average! < 10)
    .sort((a, b) => a.average! - b.average!);
  const rate = done.length ? (100 * passed) / done.length : null;
  const coverage = rows.length ? (100 * done.length) / rows.length : 0;
  const missing = rows.length - done.length;
  const components = (list: typeof rows) => [
    mean(list.map((r) => r.ca)),
    mean(list.map((r) => mark(r.test))),
    mean(list.map((r) => mark(r.exam))),
  ];
  const means = components(rows);
  const labels = ["Continuous assessment", "Test", "Exam", "English average"];
  const colors = ["#4678ce", "#8762c1", "#d28830", "#15856f"];
  const visible = rows.filter(
    (r) =>
      r.p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All results" || status(r.orderValue) === filter)
  );
  if (sort === "Name A–Z")
    visible.sort((a, b) => a.p.name.localeCompare(b.p.name));
  if (sort === "Highest average")
    visible.sort((a, b) => (b.orderValue ?? -1) - (a.orderValue ?? -1));
  if (sort === "Lowest average")
    visible.sort((a, b) => (a.orderValue ?? 21) - (b.orderValue ?? 21));
  function reset() {
    setSearch("");
    setFilter("All results");
    setSort("Class order");
    setNotice("");
    setEditing(null);
  }
  function exportFile() {
    const cell = (v: number | null) => (v === null ? "" : fmt(v));
    const data = annual
      ? [
          ["Pupil", ...terms, "Annual average"],
          ...rows.map((r) => [
            r.p.name,
            ...r.scores.map(cell),
            cell(r.average),
          ]),
        ]
      : [
          [
            "Pupil",
            "Continuous assessment",
            "Test",
            "Exam",
            "Subject average",
            "Status",
          ],
          ...rows.map((r) => [
            r.p.name,
            cell(r.ca),
            r.test,
            r.exam,
            cell(r.average),
            status(r.average),
          ]),
        ];
    const csv = data.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = (
      group.name +
      "-" +
      (annual ? "Annual" : t) +
      "-English-Marks.csv"
    ).replace(/[\\/:*?"<>|\s]/g, "-");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setNotice("CSV prepared for the whole class.");
  }
  function field(r: (typeof rows)[number], name: keyof Marks) {
    return (
      <td key={name}>
        <input
          className="ar-no-print"
          aria-label={r.p.name + " " + name + " mark"}
          inputMode="decimal"
          placeholder="—"
          value={r[name]}
          disabled={failed.current || store.blocked}
          onFocus={(e) => {
            e.target.select();
            setEditing({ key: r.key, average: r.average });
          }}
          onBlur={() => {
            setEditing(null);
            setNotice("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onChange={(e) => {
            const value = e.target.value.replace(",", ".");
            if (
              value !== "" &&
              (!/^\d+(\.\d*)?$/.test(value) || mark(value) === null)
            ) {
              setNotice(
                "Enter a mark from 0 to 20. The previous value is unchanged."
              );
              return;
            }
            void save({
              ...latest.current.data,
              [r.key]: {
                ...(latest.current.data[r.key] ?? { test: r.test, exam: r.exam }),
                [name]: value,
              },
            });
          }}
        />
        <span className="ar-paper">{r[name] || "—"}</span>
      </td>
    );
  }
  const stats: [IconName, string, string, string][] = [
    [
      "Statistics",
      "Class average",
      fmt(avg),
      annual ? "Annual · out of 20" : "English · out of 20",
    ],
    [
      "target",
      "Success rate",
      percent(rate),
      passed + " of " + done.length + " passed",
    ],
    [
      "range",
      "Lowest – highest",
      low === null ? "—" : fmt(low) + " – " + fmt(high),
      "Completed results",
    ],
    [
      "check",
      "Completed",
      done.length + " / " + rows.length,
      percent(coverage) + " · " + missing + " incomplete",
    ],
  ];
  const overview = [
    ["Registered pupils", rows.length],
    ["Completed results", done.length],
    ["Incomplete results", missing],
    ["At least 10/20", passed],
    ["Below 10/20", support.length],
    ["Class average", fmt(avg)],
    ["Success rate", percent(rate)],
    ["Highest average", fmt(high)],
    ["Lowest average", fmt(low)],
    ...means.map((v, i) => [labels[i] + " average", fmt(v)]),
  ];
  const title = annual
    ? "Annual English results"
    : register
    ? "Marks register"
    : tab === "Statistics"
    ? "Class performance"
    : "Academic results report";
  return (
    <div className="ar-container">
      <style>{css}</style>
      <div className="ar-head ar-line ar-no-print">
        <div className="ar-inline">
          <span className="ar-logo">
            <Icon name="cap" />
          </span>
          <div>
            <small>ENGLISH · {annual ? "FULL YEAR" : t.toUpperCase()}</small>
            <h1>Academic Results</h1>
          </div>
        </div>
        {group && (
          <label>
            Class{" "}
            <select
              value={group.id}
              onChange={(e) => {
                setClassId(e.target.value);
                reset();
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!group ? (
        <section className="ar-box">
          Create a class in My Classes to begin.
        </section>
      ) : store.blocked ? (
        <p role="alert" className="ar-alert">
          The academic register could not be read. Editing is paused to protect
          saved marks. Check browser storage before reopening this page.
        </p>
      ) : (
        <>
          <div className="ar-tabs ar-no-print">
            {tabs.map((name) => (
              <button
                type="button"
                aria-pressed={tab === name}
                key={name}
                onClick={() => {
                  setTab(name);
                  reset();
                }}
              >
                <Icon name={name} />
                {name}
              </button>
            ))}
          </div>
          {tab !== "Report" && (
            <div className="ar-cards ar-no-print">
              {stats.map(([icon, label, value, hint], i) => (
                <div key={label} style={{ borderTopColor: colors[i] }}>
                  <span className="ar-inline">
                    <i
                      style={{ color: colors[i], background: colors[i] + "17" }}
                    >
                      <Icon name={icon} />
                    </i>
                    {label}
                  </span>
                  <strong>{value}</strong>
                  <small>{hint}</small>
                  {i === 3 && (
                    <div className="ar-track">
                      <div style={{ width: coverage + "%" }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {error && (
            <p className="ar-alert" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <div role="status" className="ar-msg ar-no-print">
              {notice}
            </div>
          )}
          <section className="ar-box">
            <div className="ar-line ar-no-print">
              <h2>{title}</h2>
              <div className="ar-inline">
                {(register || annual) && (
                  <button disabled={!rows.length} onClick={exportFile}>
                    <Icon name="download" />
                    Class CSV
                  </button>
                )}
                <button className="ar-main" onClick={() => window.print()}>
                  <Icon name="print" />
                  Print
                </button>
              </div>
            </div>
            {tab !== "Report" && (
              <h2 className="ar-paper">
                {title} · {group.name} · {annual ? details["Academic year"] : t}
              </h2>
            )}
            {(register || annual) && (
              <>
                <div className="ar-tools ar-no-print">
                  <label className="ar-inline">
                    <Icon name="search" />
                    <input
                      type="search"
                      aria-label="Search pupils"
                      placeholder="Search pupils"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Filter results"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {[
                      "All results",
                      "Passed",
                      "Below average",
                      "Incomplete",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort pupils"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    {[
                      "Class order",
                      "Name A–Z",
                      "Highest average",
                      "Lowest average",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
                <p>
                  {visible.length} of {rows.length} pupils · All marks out of
                  20. {register && "CA comes from continuous assessment."}
                </p>
                <div
                  className="ar-scroll"
                  role="region"
                  tabIndex={0}
                  aria-label={title}
                >
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Pupil",
                          ...(annual ? terms : ["CA", "Test", "Exam"]),
                          annual ? "Annual" : "Average",
                          "Status",
                        ].map((x) => (
                          <th scope="col" key={x}>
                            {x}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((r) => (
                        <tr key={r.key}>
                          <th scope="row">
                            <small>{r.i + 1}</small> {r.p.name}
                          </th>
                          {annual ? (
                            r.scores.map((v, i) => <td key={i}>{fmt(v)}</td>)
                          ) : (
                            <>
                              <td>{fmt(r.ca)}</td>
                              {field(r, "test")}
                              {field(r, "exam")}
                            </>
                          )}
                          <td>
                            <b>{fmt(r.average)}</b>
                          </td>
                          <td>
                            <span
                              className={
                                "ar-pill " +
                                (r.average === null
                                  ? ""
                                  : r.average >= 10
                                  ? "ar-pass"
                                  : "ar-low")
                              }
                            >
                              {status(r.average)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">Whole class</th>
                        {(annual
                          ? terms.map((_, i) =>
                              mean(rows.map((r) => r.scores[i]))
                            )
                          : means
                        ).map((v, i) => (
                          <td key={i}>{fmt(v)}</td>
                        ))}
                        <td>{fmt(avg)}</td>
                        <td>{percent(rate)} passed</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {!visible.length && (
                  <p>
                    {rows.length
                      ? "No matches. Change the search or result filter."
                      : "Add pupils in My Classes to begin."}
                  </p>
                )}
                <p className="ar-note">
                  {annual
                    ? "The annual average requires all three terms and gives each equal weight."
                    : "English average = " +
                      formula +
                      ". All three marks are required."}{" "}
                  Class averages use available marks. The pass rate uses
                  completed results.
                </p>
                <div className="ar-line ar-no-print">
                  <small>
                    Print shows visible pupils. CSV includes the whole class.
                  </small>
                  {register && (
                    <button
                      className="ar-clear"
                      onClick={clear}
                      disabled={!rows.some((r) => r.test || r.exam)}
                    >
                      <Icon name="trash" />
                      Clear term marks
                    </button>
                  )}
                </div>
              </>
            )}
            {tab === "Statistics" && (
              <div className="ar-charts">
                <section>
                  <h3>Average marks</h3>
                  {[...means, avg].map((v, i) => (
                    <Bar
                      key={i}
                      label={labels[i]}
                      value={fmt(v) + " /20"}
                      width={(v ?? 0) * 5}
                      color={colors[i]}
                    />
                  ))}
                  <p>Each average uses the available marks for that column.</p>
                </section>
                <section>
                  <h3>English average distribution</h3>
                  {[0, 5, 10, 12, 14, 16].map((min, i) => {
                    const max = [5, 10, 12, 14, 16, 21][i];
                    const n = values.filter((v) => v >= min && v < max).length;
                    const share = done.length ? (100 * n) / done.length : null;
                    return (
                      <Bar
                        key={min}
                        label={max === 21 ? "16–20" : min + " to <" + max}
                        value={n + " · " + percent(share)}
                        width={share ?? 0}
                        color={i < 2 ? "#ce5367" : "#168774"}
                      />
                    );
                  })}
                </section>
                <section>
                  <h3>Same pupils, three marks</h3>
                  <p>
                    Comparison for {done.length} pupils with complete results.
                  </p>
                  {components(done).map((v, i) => (
                    <Bar
                      key={i}
                      label={labels[i]}
                      value={fmt(v) + " /20"}
                      width={(v ?? 0) * 5}
                      color={colors[i]}
                    />
                  ))}
                  <p>
                    CA and the test each contribute one sixth. The exam
                    contributes two thirds. These differences alone cannot show
                    whether CA improved exam performance.
                  </p>
                </section>
                <section>
                  <h3>Pupils needing support</h3>
                  {support.map((r) => (
                    <div className="ar-line ar-support" key={r.key}>
                      <div>
                        <strong>{r.p.name}</strong>
                        <br />
                        <small>
                          CA {fmt(r.ca)} · Test {r.test} · Exam {r.exam}
                        </small>
                      </div>
                      <b className="ar-pill ar-low">{fmt(r.average)}</b>
                    </div>
                  ))}
                  <p>
                    {!done.length
                      ? "No complete results yet."
                      : !support.length
                      ? "No completed averages below 10/20."
                      : "Review individual answers for recurring errors before planning support."}
                  </p>
                </section>
              </div>
            )}
            {tab === "Report" && (
              <>
                <div className="ar-fields ar-no-print">
                  {(Object.keys(details) as (keyof typeof details)[]).map(
                    (k) => (
                      <label key={k}>
                        {k}
                        <input
                          value={details[k]}
                          onChange={(e) =>
                            setDetails({ ...details, [k]: e.target.value })
                          }
                        />
                      </label>
                    )
                  )}
                </div>
                <article className="ar-report">
                  <div>
                    <b>People's Democratic Republic of Algeria</b>
                    <br />
                    Ministry of National Education
                    <br />
                    {details.School}
                    <h2>English Academic Results</h2>
                  </div>
                  <div className="ar-line">
                    <b>{details.Teacher}</b>
                    <span>
                      {group.name} · {t} · {details["Academic year"]}
                    </span>
                  </div>
                  <h3>1. Statistical overview</h3>
                  <table>
                    <tbody>
                      {overview.slice(0, 6).map(([key, value], i) => (
                        <tr key={key}>
                          <th scope="row">{key}</th>
                          <td>{value}</td>
                          <th>{overview[i + 6][0]}</th>
                          <td>{overview[i + 6][1]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <h3>2. Pedagogical interpretation</h3>
                  <p>
                    {done.length
                      ? "Of the " +
                        done.length +
                        " completed results, " +
                        passed +
                        " reached at least 10/20 and " +
                        support.length +
                        " fell below 10/20. The class average was " +
                        fmt(avg) +
                        "/20."
                      : "There are no complete results to interpret."}{" "}
                    The success rate excludes incomplete results ({missing}).
                  </p>
                  <h3>3. Recommended actions</h3>
                  <ul>
                    {missing > 0 && (
                      <li>
                        Complete missing marks before drawing conclusions about
                        the whole class.
                      </li>
                    )}
                    <li>
                      Review recurring errors in reading, grammar and written
                      production across tests and exams.
                    </li>
                    <li>
                      Group pupils by the difficulties observed. Plan targeted
                      practice and check progress with a follow-up task.
                    </li>
                  </ul>
                  <h3>4. Calculation method</h3>
                  <p>
                    English average = {formula}. CA means continuous assessment.
                  </p>
                  <div className="ar-line ar-sign">
                    <b>Teacher’s signature</b>
                    <b>Administration’s signature</b>
                  </div>
                </article>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
const css = `
.ar-container{--ink:#193357;--line:#dfe6ef;--mint:#107c70;color:var(--ink);font:14px/1.5 Inter,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere;container-type:inline-size}
.ar-container *{box-sizing:border-box;min-width:0}
.ar-container :is(h1,h2,h3,p){margin:0;color:inherit}
.ar-container h1{font-size:clamp(21px,3vw,30px);letter-spacing:-.8px;line-height:1.22}
.ar-container h2{font-size:19px}
.ar-container h3{font-size:16px}
.ar-container p,.ar-container small{color:#566b83;font-size:13px}
.ar-container p{margin:13px 0}
.ar-container svg{flex:none}
.ar-line,.ar-inline,.ar-container button{display:flex;align-items:center;gap:9px}
.ar-line{justify-content:space-between;flex-wrap:wrap}
.ar-inline{flex-wrap:wrap}
.ar-container :is(input,select,button){font-family:inherit;font-size:14px;font-weight:600;border:1px solid var(--line);border-radius:11px;padding:10px 13px;color:var(--ink);background:white;min-height:44px;max-width:100%}
.ar-container button{justify-content:center;cursor:pointer}
.ar-container button:disabled{cursor:default;opacity:.5}
.ar-container :focus-visible{outline:3px solid #6796df;outline-offset:1px}
.ar-head{padding:21px 23px;background:linear-gradient(110deg,#18365e,#235579 62%,#147c77);border-radius:20px;color:white;position:relative;isolation:isolate;overflow:hidden}
.ar-head:after{content:"";width:330px;height:330px;background:repeating-radial-gradient(circle,transparent 0 17px,#ffffff15 18px 19px);position:absolute;right:8%;top:-50px;z-index:-1}
.ar-head small{font-size:11px;letter-spacing:1.7px;color:#abf1e0;font-weight:700}
.ar-head label{font-weight:600;max-width:100%}
.ar-head select{margin-left:6px;width:150px;max-width:70%}
.ar-logo,.ar-cards i{display:grid;place-items:center;flex:none}
.ar-logo{width:54px;height:54px;border:1px solid #ffffff42;background:#ffffff1a;border-radius:16px;margin-right:5px}
.ar-logo svg{width:32px;height:32px}
.ar-tabs,.ar-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
.ar-tabs{background:#e9eff7;padding:5px;border-radius:15px;gap:4px}
.ar-tabs button{padding:8px 4px;border:0;background:transparent;color:#52647b;font-size:13px}
.ar-tabs button[aria-pressed=true]{background:white;color:#195697;box-shadow:0 2px 6px #203b611a}
.ar-cards>div,.ar-box{background:white;border:1px solid var(--line);border-radius:17px;box-shadow:0 4px 16px #19345006;padding:18px}
.ar-cards>div{border-top:3px solid;padding:14px}
.ar-cards .ar-inline{font-size:12px;font-weight:650}
.ar-cards i{width:32px;height:32px;border-radius:10px}
.ar-cards strong{display:block;margin:9px 0 2px;font-size:clamp(19px,2.7cqw,26px);letter-spacing:-.55px}
.ar-cards>div:nth-child(3) strong{font-size:clamp(16px,2.2cqw,22px)}
.ar-cards small{font-size:12px}
.ar-track{height:7px;border-radius:10px;background:#edf1f6;margin-top:7px;overflow:hidden}
.ar-track div{height:100%;background:var(--mint);border-radius:inherit}
.ar-container .ar-main{background:#265894;color:white;border-color:#265894}
.ar-tools,.ar-fields{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:17px 0}
.ar-fields{grid-template-columns:1fr 2fr 1fr}
.ar-fields input{width:100%;display:block;margin-top:6px}
.ar-tools label{position:relative}
.ar-tools svg{position:absolute;left:12px;color:#657c98}
.ar-tools input{width:100%;padding-left:39px;font-weight:400}
.ar-scroll{overflow:auto;max-height:65vh;border:1px solid var(--line);border-radius:13px;scroll-padding:54px 6px 50px 160px}
.ar-container table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px}
.ar-container :is(th,td){text-align:center;padding:10px 8px;border:0;border-bottom:1px solid var(--line);background:white;color:var(--ink)}
.ar-scroll table{min-width:665px}
.ar-scroll tr>*:first-child{text-align:left;position:sticky;left:0;width:25%;box-shadow:1px 0 var(--line);white-space:normal;z-index:1}
.ar-scroll small{display:inline-block;width:23px;text-align:center;font-weight:400}
.ar-scroll thead th,.ar-scroll tfoot tr>*{position:sticky;z-index:2;background:#203f67;color:white;font-weight:700;top:0;font-size:13px;padding:13px 8px}
.ar-scroll tfoot tr>*{top:auto;bottom:0;background:#e5f5f1;color:#126558}
.ar-scroll :is(tfoot,thead) tr>*:first-child{z-index:3}
.ar-scroll tbody tr:nth-child(even)>*{background:#f8fafd}
.ar-scroll tbody tr:is(:hover,:focus-within)>*{background:#eef5ff}
.ar-scroll input{width:76px;text-align:center;padding:6px 2px;font-size:16px;border-color:#cbd8e8}
.ar-scroll td b{font-size:16px}
.ar-pill{display:inline-block;background:#fff2d9;color:#85540b;padding:5px 10px;font-weight:650;white-space:nowrap;font-size:12px;border-radius:20px}
.ar-pass{background:#ddf6ed;color:#106b50}
.ar-low,.ar-container .ar-clear,.ar-container .ar-alert{background:#fff0f2;color:#a33447;border-color:#f4d6dc}
.ar-container .ar-note,.ar-msg,.ar-container .ar-alert{padding:13px;border-radius:10px}
.ar-container .ar-note,.ar-msg{background:#edf4fc;color:#32547e}
.ar-msg{position:sticky;top:86px;z-index:6;box-shadow:0 4px 16px #19335019}
.ar-charts{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px}
.ar-charts section{padding:16px;border:1px solid var(--line);border-radius:14px}
.ar-bar{margin:15px 0;font-size:13px}
.ar-support{padding:12px 0;border-bottom:1px solid var(--line)}
.ar-report{font:12pt/1.45 "Times New Roman",serif;color:#192b45}
.ar-report>div:first-child{text-align:center;border-block:2px solid;padding:12px;margin-bottom:12px}
.ar-report h3{margin:16px 0 6px;color:#244b7b}
.ar-report p,.ar-report table{font:inherit;color:inherit}
.ar-report th{text-align:left;white-space:normal;background:#f3f6fa}
.ar-sign{margin:32px 0}
.ar-paper{display:none}
@container(max-width:760px){
.ar-cards,.ar-tabs{grid-template-columns:1fr 1fr}
.ar-tools{grid-template-columns:1fr 1fr}
.ar-tools label{grid-column:1/-1}
.ar-fields,.ar-charts{grid-template-columns:1fr}
.ar-head,.ar-box{padding:14px}
.ar-scroll tr>*:first-child{width:135px}
}
@container(max-width:480px){
.ar-logo{display:none}
.ar-head label{width:100%}
.ar-cards>div,.ar-box{padding:10px}
.ar-cards .ar-inline{gap:4px;font-size:11px}
.ar-cards i{width:25px;height:25px}
.ar-container button,.ar-container select{font-size:12px;gap:5px;padding:8px 5px}
.ar-tools{grid-template-columns:1fr}
.ar-scroll tr>*:first-child{width:105px;font-size:12px}
.ar-report table{font-size:12px;table-layout:fixed}
.ar-report :is(th,td){padding:5px}
}
@media print{
@page{size:A4 landscape;margin:12mm}
.ar-container{container-type:normal;width:100%;font:11pt "Times New Roman",serif;color:black}
.ar-container .ar-no-print{display:none!important}
.ar-container .ar-paper{display:block}
.ar-box,.ar-scroll{border:0;box-shadow:none;overflow:visible;max-height:none;padding:0}
.ar-container table{min-width:0;font-size:11pt;border-collapse:collapse}
.ar-container table tr>*{position:static!important;box-shadow:none!important;background:white!important;color:black!important;border:1px solid #888;padding:5px}
.ar-container thead{display:table-header-group}
.ar-container tfoot{display:table-row-group}
.ar-container tr,.ar-support,.ar-sign,.ar-bar{break-inside:avoid}
.ar-container h3{break-after:avoid}
.ar-container .ar-pill,.ar-container p{background:white;color:black;padding:0}
.ar-track{print-color-adjust:exact;-webkit-print-color-adjust:exact}
.ar-report{line-height:1.15}
.ar-report h3,.ar-report p,.ar-report ul{margin-block:7px}
.ar-sign{margin:18px 0}
}
`;
