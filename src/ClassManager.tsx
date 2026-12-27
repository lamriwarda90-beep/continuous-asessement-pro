import React, { useState, useRef, useEffect } from "react";

type Observation = {
  criterion: string;
  positive: boolean;
  date: string;
  term: string;
};
type Pupil = { id: string; name: string; records: Observation[] };
type SchoolClass = { id: string; name: string; pupils: Pupil[] };
type Props = {
  classes: SchoolClass[];
  setClasses: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
};
const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const normal = (s: string) => clean(s).normalize("NFC").toLowerCase();
const count = (n: number, noun = "pupil") =>
  n + " " + noun + (n === 1 ? "" : noun === "class" ? "es" : "s");
const initials = (s: string) =>
  clean(s)
    .split(" ")
    .slice(0, 2)
    .map((x) => Array.from(x)[0])
    .join("")
    .toUpperCase();
const palette = [
  "#255ea8",
  "#117769",
  "#8057ae",
  "#a45621",
  "#18758c",
  "#a04366",
];
function tint(i: number) {
  const color = palette[i % palette.length];
  return { color, backgroundColor: color + "12" };
}
const paths = {
  class: "M3 3h18v12H3zM8 21l4-6 4 6M7 7h10M7 11h6",
  people:
    "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 15q5 1 5 6",
  add: "M5 12h14M12 5v14",
  pupil: "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21a7 7 0 0 1 14 0M19 6v8m-4-4h8",
  check: "m4 12 5 5L20 6",
  edit: "M4 20h5L21 8l-5-5L4 15ZM13 6l5 5",
  trash: "M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  transfer: "M3 7h18m-4-4 4 4-4 4M21 17H3m4-4-4 4 4 4",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  close: "M6 6l12 12M18 6 6 18",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",
  notes: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h4",
};
function icon(name: keyof typeof paths) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3.6 : 1.8}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
const titles = {
  create: "New class",
  rename: "Rename class",
  add: "Add pupils",
  edit: "Edit pupil name",
  move: "Transfer pupil",
  remove: "Delete pupil",
  drop: "Delete class",
};
type Mode = keyof typeof titles;
type Action = { mode: Mode; classId: string; pupilId?: string };

export default function ClassManager({ classes, setClasses }: Props) {
  const [selected, select] = useState("");
  const [query, search] = useState("");
  const [sort, order] = useState("az");
  const [menu, expand] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [value, change] = useState("");
  const [notice, notify] = useState("");
  const dialog = useRef<HTMLDialogElement & { close(): void; showModal(): void; open: boolean }>(null);
  const current = classes.find((c) => c.id === selected) || classes[0];
  const pupils = current?.pupils || [];
  const observations = (c: SchoolClass) =>
    c.pupils.reduce((n, p) => n + p.records.length, 0);
  const total = classes.reduce((n, c) => n + c.pupils.length, 0);
  const visible = pupils.filter((p) => normal(p.name).includes(normal(query)));
  if (sort !== "original")
    visible.sort(
      (a, b) => a.name.localeCompare(b.name) * (sort === "az" ? 1 : -1)
    );

  function choose(id: string, message = "") {
    select(id);
    search("");
    expand("");
    notify(message);
  }
  function open(mode: Mode, p?: Pupil) {
    change(
      mode === "rename" ? current.name : mode === "edit" && p ? p.name : ""
    );
    setAction({ mode, classId: current?.id || "", pupilId: p?.id });
    notify("");
  }
  function close() {
    dialog.current?.close();
    setAction(null);
    change("");
  }
  useEffect(() => {
    const el = dialog.current;
    if (!action || !el) return;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>(
      "input,textarea,select,[data-cancel]"
    )?.focus();
  }, [action]);

  // Always bind an open form to its original class and pupil.
  const mode = action?.mode;
  const group = classes.find((c) => c.id === action?.classId);
  const pupil = group?.pupils.find((p) => p.id === action?.pupilId);
  const target = classes.find((c) => c.id === value && c.id !== group?.id);
  const deleting = mode === "remove" || mode === "drop";
  const name = clean(value);
  const seen = new Set(group?.pupils.map((p) => normal(p.name)) || []);
  const incoming: string[] = [],
    duplicates: string[] = [];
  if (mode === "add") {
    for (const entry of value
      .split(/\r\n?|\n/)
      .map(clean)
      .filter(Boolean)) {
      const k = normal(entry);
      if (seen.has(k)) duplicates.push(entry);
      else {
        seen.add(k);
        incoming.push(entry);
      }
    }
  }
  function validation() {
    if (!mode) return "";
    if (mode !== "create" && !group)
      return "This class is no longer available.";
    if ((mode === "edit" || mode === "remove" || mode === "move") && !pupil)
      return "This pupil is no longer in this class.";
    if (mode === "create" || mode === "rename") {
      if (!name) return "Enter a class name.";
      if (
        classes.some(
          (c) =>
            (mode === "create" || c.id !== group?.id) &&
            normal(c.name) === normal(name)
        )
      )
        return "This class name is already in use.";
    }
    if (mode === "edit") {
      if (!name) return "Enter a pupil name.";
      if (
        group?.pupils.some(
          (p) => p.id !== pupil?.id && normal(p.name) === normal(name)
        )
      )
        return "Another pupil in this class has that name.";
    }
    if (mode === "add" && !incoming.length)
      return duplicates.length
        ? "All names are duplicates."
        : "Enter at least one name.";
    if (mode === "move") {
      if (!target) return "Choose a destination class.";
      if (
        pupil &&
        target.pupils.some(
          (p) => p.id === pupil.id || normal(p.name) === normal(pupil.name)
        )
      )
        return "This pupil or a pupil with the same name is already in that class.";
    }
    if (mode === "drop" && group?.pupils.length && name !== clean(group.name))
      return "Enter the class name exactly to confirm.";
    if (mode === "remove" && value !== "yes")
      return "Confirm the deletion first.";
    return "";
  }
  const error = validation();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!mode || error) return;
    if (mode === "create") {
      const id = uid();
      setClasses((old) => [...old, { id, name, pupils: [] }]);
      choose(id);
      change("");
      setAction({ mode: "add", classId: id });
      return;
    }
    if (!group) return;
    const source = group.id;
    const update = (fn: (c: SchoolClass) => SchoolClass) =>
      setClasses((old) => old.map((c) => (c.id === source ? fn(c) : c)));
    let message = "";
    if (mode === "rename") {
      update((c) => ({ ...c, name }));
      message = "Class renamed to " + name + ".";
    } else if (mode === "drop") {
      setClasses((old) => old.filter((c) => c.id !== source));
      choose("", group.name + " deleted.");
      close();
      return;
    } else if (mode === "add") {
      const additions: Pupil[] = incoming.map((n) => ({
        id: uid(),
        name: n,
        records: [],
      }));
      update((c) => ({ ...c, pupils: [...c.pupils, ...additions] }));
      message =
        count(additions.length) +
        " added to " +
        group.name +
        "." +
        (duplicates.length
          ? " Skipped " + count(duplicates.length, "duplicate") + "."
          : "");
      search("");
    } else if (pupil) {
      if (mode === "edit") {
        update((c) => ({
          ...c,
          pupils: c.pupils.map((p) => (p.id === pupil.id ? { ...p, name } : p)),
        }));
        message = "Pupil name updated.";
        search("");
      } else if (mode === "remove") {
        update((c) => ({
          ...c,
          pupils: c.pupils.filter((p) => p.id !== pupil.id),
        }));
        message = pupil.name + " removed from " + group.name + ".";
      } else if (mode === "move" && target) {
        // Reuse the current pupil object, including its ID and observations.
        setClasses((old) => {
          const moving = old
            .find((c) => c.id === source)
            ?.pupils.find((p) => p.id === pupil.id);
          const to = old.find((c) => c.id === target.id);
          if (
            !moving ||
            !to ||
            to.pupils.some(
              (p) =>
                p.id === moving.id || normal(p.name) === normal(moving.name)
            )
          )
            return old;
          return old.map((c) =>
            c.id === source
              ? { ...c, pupils: c.pupils.filter((p) => p.id !== moving.id) }
              : c.id === to.id
              ? { ...c, pupils: [...c.pupils, moving] }
              : c
          );
        });
        message = pupil.name + " transferred to " + target.name + ".";
      }
    }
    close();
    expand("");
    notify(message);
  }
  return (
    <div className="cm-container">
      <style>{css}</style>
      <div className="cm-head cm-line">
        <div className="cm-inline">
          <span className="cm-logo">{icon("class")}</span>
          <div>
            <small>ASSESSMENT PRO</small>
            <h1>My Classes</h1>
          </div>
        </div>
        <strong className="cm-totals">
          {count(classes.length, "class")} · {count(total)}
        </strong>
      </div>
      <div className="cm-line cm-heading">
        <h2>Class directory</h2>
        <button
          type="button"
          className="cm-main"
          onClick={() => open("create")}
        >
          {icon("add")}New class
        </button>
      </div>
      {notice && (
        <div className="cm-line cm-feedback" role="status">
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => notify("")}
          >
            {icon("close")}
          </button>
        </div>
      )}
      {!current ? (
        <div className="cm-empty">
          <h3>Create your first class</h3>
          <p>Select New class, then paste your pupil list.</p>
        </div>
      ) : (
        <>
          <div className="cm-grid">
            {classes.map((c, i) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={current.id === c.id}
                onClick={() => choose(c.id)}
                style={{ color: tint(i).color }}
              >
                <span className="cm-line">
                  <span className="cm-square" style={tint(i)}>
                    {icon("class")}
                  </span>
                  {c.id === current.id && (
                    <span className="cm-tick">{icon("check")}</span>
                  )}
                </span>
                <strong dir="auto">{c.name}</strong>
                <small>{count(c.pupils.length)}</small>
              </button>
            ))}
          </div>
          <section className="cm-box">
            <div className="cm-line">
              <div className="cm-inline">
                <span
                  className="cm-square"
                  style={tint(classes.indexOf(current))}
                >
                  {icon("people")}
                </span>
                <div>
                  <h2 dir="auto">{current.name}</h2>
                  <small>
                    {count(pupils.length)} ·{" "}
                    {count(observations(current), "observation")}
                  </small>
                </div>
              </div>
              <div className="cm-inline">
                <button
                  type="button"
                  aria-label="Rename class"
                  title="Rename class"
                  onClick={() => open("rename")}
                >
                  {icon("edit")}
                </button>
                <button
                  type="button"
                  className="cm-danger"
                  aria-label="Delete class"
                  title="Delete class"
                  onClick={() => open("drop")}
                >
                  {icon("trash")}
                </button>
                <button
                  type="button"
                  className="cm-main"
                  onClick={() => open("add")}
                >
                  {icon("pupil")}Add pupils
                </button>
              </div>
            </div>
            <div className="cm-filters">
              <div className="cm-find">
                {icon("search")}
                <input
                  aria-label="Search pupils"
                  placeholder="Search pupils"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    expand("");
                  }}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => search("")}
                  >
                    {icon("close")}
                  </button>
                )}
              </div>
              <select
                aria-label="Sort pupils"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="az">Name A–Z</option>
                <option value="za">Name Z–A</option>
                <option value="original">Original order</option>
              </select>
            </div>
            <div className="cm-line cm-label">
              <strong>Pupil directory</strong>
              <small aria-live="polite">
                {visible.length} of {pupils.length}
              </small>
            </div>
            {!visible.length && (
              <div className="cm-empty">
                {pupils.length
                  ? "No matching pupils. Try another name."
                  : "Use Add pupils to enter one name or paste a list."}
              </div>
            )}
            {visible.map((p) => (
              <article key={p.id}>
                <div className="cm-person">
                  <span
                    className="cm-square"
                    aria-hidden="true"
                    style={tint(
                      p.id.split("").reduce((n, x) => n + x.charCodeAt(0), 0)
                    )}
                  >
                    {initials(p.name)}
                  </span>
                  <div>
                    <strong dir="auto">{p.name}</strong>
                    <small>
                      {icon("notes")}
                      {count(p.records.length, "observation")}
                    </small>
                  </div>
                  <button
                    type="button"
                    aria-expanded={menu === p.id}
                    aria-label={"Actions for " + p.name}
                    onClick={() => expand(menu === p.id ? "" : p.id)}
                  >
                    {icon("more")}
                  </button>
                </div>
                {menu === p.id && (
                  <div className="cm-inline cm-options">
                    <button type="button" onClick={() => open("edit", p)}>
                      {icon("edit")}Edit name
                    </button>
                    <button
                      type="button"
                      disabled={classes.length < 2}
                      onClick={() => open("move", p)}
                    >
                      {icon("transfer")}Transfer
                    </button>
                    <button
                      type="button"
                      className="cm-danger"
                      onClick={() => open("remove", p)}
                    >
                      {icon("trash")}Delete
                    </button>
                  </div>
                )}
              </article>
            ))}
          </section>
        </>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="cm-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {mode && (
          <form key={mode} onSubmit={submit}>
            <h2 id="cm-dialog-title">{titles[mode]}</h2>
            {mode !== "create" && (
              <p>
                <bdi>{group?.name}</bdi>
                {pupil && (
                  <>
                    {" "}
                    · <bdi>{pupil.name}</bdi>
                  </>
                )}
              </p>
            )}
            {(mode === "create" || mode === "rename" || mode === "edit") && (
              <label>
                {mode === "edit" ? "Pupil name" : "Class name"}
                <input
                  dir="auto"
                  placeholder={mode === "edit" ? "Full name" : "e.g. MS4-1"}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              </label>
            )}
            {mode === "add" && (
              <>
                <label>
                  Pupil names
                  <textarea
                    dir="auto"
                    rows={5}
                    placeholder="Type or paste one name per line"
                    value={value}
                    onChange={(e) => change(e.target.value)}
                  />
                </label>
                <p aria-live="polite">
                  {incoming.length} new · {duplicates.length} duplicates
                </p>
                {!!duplicates.length && (
                  <div className="cm-warn">
                    Skipping duplicate names · {duplicates.join(", ")}. Add an
                    initial if two pupils share a name.
                  </div>
                )}
                <button
                  type="button"
                  disabled={!value}
                  onClick={() => change("")}
                >
                  Clear
                </button>
              </>
            )}
            {mode === "move" && (
              <>
                <label>
                  Destination class
                  <select
                    value={value}
                    onChange={(e) => change(e.target.value)}
                  >
                    <option value="">Choose a class</option>
                    {classes
                      .filter((c) => c.id !== group?.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </label>
                <p>
                  The pupil keeps their ID and observations. Review
                  class-specific seating and diagnostic records separately.
                </p>
              </>
            )}
            {deleting && group && (
              <>
                <div className="cm-warn">
                  {mode === "drop"
                    ? "This removes the class, " +
                      count(group.pupils.length) +
                      " and " +
                      count(observations(group), "observation") +
                      "."
                    : "This removes the pupil and " +
                      count(pupil?.records.length || 0, "observation") +
                      "."}{" "}
                  This cannot be undone here. Back up your records first.
                </div>
                {mode === "drop" && !!group.pupils.length && (
                  <label>
                    Type {group.name} to confirm
                    <input
                      autoComplete="off"
                      value={value}
                      onChange={(e) => change(e.target.value)}
                    />
                  </label>
                )}
                {mode === "remove" && (
                  <label className="cm-confirm">
                    <input
                      type="checkbox"
                      checked={value === "yes"}
                      onChange={(e) => change(e.target.checked ? "yes" : "")}
                    />
                    I understand this removes the pupil.
                  </label>
                )}
              </>
            )}
            {error && value && <p role="alert">{error}</p>}
            <div className="cm-inline cm-options">
              <button type="button" data-cancel onClick={close}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={!!error}
                className={deleting ? "cm-delete" : "cm-main"}
              >
                {deleting ? icon("trash") : icon("check")}
                {mode === "add"
                  ? "Add " + count(incoming.length)
                  : mode === "move"
                  ? "Confirm transfer"
                  : mode === "create"
                  ? "Create class"
                  : deleting
                  ? titles[mode]
                  : "Save name"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
const css = `
.cm-container{--ink:#193357;--line:#dfe6ef;--mint:#107c70;color:var(--ink);font:14px/1.5 Inter,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere;container-type:inline-size}
.cm-container *{box-sizing:border-box;min-width:0}
.cm-container :is(h1,h2,h3,p){margin:0;color:inherit}
.cm-container h1{font-size:clamp(21px,3vw,30px);letter-spacing:-.8px;line-height:1.22}
.cm-container h2{font-size:19px}
.cm-container h3{font-size:16px}
.cm-container p,.cm-container small{color:#566b83;font-size:13px}
.cm-container p{margin:13px 0}
.cm-container svg{flex:none}
.cm-line,.cm-inline,.cm-container button{display:flex;align-items:center;gap:9px}
.cm-line{justify-content:space-between;flex-wrap:wrap}
.cm-inline{flex-wrap:wrap}
.cm-container :is(input,select,textarea,button){font-family:inherit;font-size:14px;font-weight:600;border:1px solid var(--line);border-radius:11px;padding:10px 13px;color:var(--ink);background:white;min-height:44px;max-width:100%}
.cm-container button{justify-content:center;cursor:pointer}
.cm-container button:disabled{cursor:default;opacity:.5}
.cm-container :focus-visible{outline:3px solid #6796df;outline-offset:1px}
.cm-head{padding:21px 23px;background:linear-gradient(110deg,#18365e,#235579 62%,#147c77);border-radius:20px;color:white;position:relative;isolation:isolate;overflow:hidden}
.cm-head:after{content:"";width:330px;height:330px;background:repeating-radial-gradient(circle,transparent 0 17px,#ffffff15 18px 19px);position:absolute;right:8%;top:-50px;z-index:-1}
.cm-head small{font-size:11px;letter-spacing:1.7px;color:#abf1e0;font-weight:700}
.cm-head label{font-weight:600;max-width:100%}
.cm-head select{margin-left:6px;width:150px;max-width:70%}
.cm-logo,.cm-cards i{display:grid;place-items:center;flex:none}
.cm-logo{width:54px;height:54px;border:1px solid #ffffff42;background:#ffffff1a;border-radius:16px;margin-right:5px}
.cm-logo svg{width:32px;height:32px}
.cm-container .cm-totals{border:1px solid #ffffff42;background:#ffffff15;border-radius:20px;padding:7px 14px}
.cm-heading{margin:22px 0 14px}
.cm-container button{touch-action:manipulation;min-width:44px;padding:10px 12px}
.cm-container .cm-main{background:#107568;border-color:#107568;color:white}
.cm-container .cm-danger{background:#fff3f4;border-color:#f7dadd;color:#a6364b}
.cm-container .cm-delete{color:white;background:#ae3045}
.cm-container button:hover:not(:disabled){box-shadow:0 2px 7px #19335723;filter:brightness(.97)}
.cm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(162px,1fr));gap:12px;margin-bottom:20px}
.cm-container .cm-grid button,.cm-box,.cm-empty{background:white;border:1px solid var(--line);border-radius:17px;padding:18px;box-shadow:0 3px 12px #19335708}
.cm-container .cm-grid button{display:block;text-align:left;padding:15px;border-top:3px solid currentColor}
.cm-container .cm-grid button[aria-pressed=true]{border-color:currentColor;box-shadow:inset 0 0 0 1px currentColor;background:linear-gradient(125deg,#ffffff,#eff7fc)}
.cm-grid strong{display:block;color:var(--ink);font-size:19px;margin:10px 0 2px}
.cm-square,.cm-tick{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;flex:none;font-weight:700}
.cm-square svg{width:23px;height:23px}
.cm-tick{background:currentColor;border-radius:50%;width:23px;height:23px}
.cm-tick svg{color:white;width:16px}
.cm-feedback{padding:8px 12px;color:#146756;background:#e5f6ee;border-radius:12px;margin:12px 0}
.cm-feedback span{flex:1}
.cm-container .cm-feedback button,.cm-container .cm-find button{border:none;color:inherit;background:transparent}
.cm-filters{display:flex;flex-wrap:wrap;gap:10px;margin:19px 0}
.cm-find{display:flex;align-items:center;padding-left:12px;color:#57728f;background:#f5f8fc;border-radius:11px;border:1px solid var(--line);flex:1 1 200px}
.cm-container .cm-find input{flex:1;background:transparent;border:none;font-weight:400}
.cm-label{padding:10px 14px;background:#eef3fa;border-radius:9px;font-size:13px}
.cm-container article{padding:12px 10px;border-bottom:1px solid #e7edf4}
.cm-container article:last-child{border:none}
.cm-container article:focus-within{background:#f7fafe}
.cm-person{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px}
.cm-person small{display:flex;align-items:center;gap:5px;font-size:12px;margin-top:3px}
.cm-person small svg{width:14px;height:14px}
.cm-person button[aria-expanded=true]{color:white;background:#245284}
.cm-options{justify-content:flex-end;margin-top:13px}
.cm-empty{padding:32px 14px;text-align:center;color:#506b87;margin-top:14px;background:#f6f9fd}
.cm-container dialog{width:min(480px,94vw);max-height:86vh;max-height:86dvh;padding:0;background:white;border:none;color:var(--ink);border-radius:19px;box-shadow:0 18px 60px #10274735;margin:auto;overflow:auto;overflow-wrap:anywhere}
.cm-container dialog::backdrop{background:#10294b70}
.cm-container dialog form{padding:22px;margin:0;display:block}
.cm-container dialog label{display:block;font-weight:600;margin:16px 0}
.cm-container dialog :is(input,select,textarea){display:block;width:100%;margin:7px 0;font-weight:400;font-size:16px}
.cm-container dialog textarea{resize:vertical;line-height:1.65}
.cm-container dialog .cm-confirm{display:flex;align-items:center;gap:10px}
.cm-container dialog input[type=checkbox]{width:21px;height:21px;min-height:21px;flex:none;accent-color:#a6364b}
.cm-container .cm-warn{background:#fff4e2;color:#864615;padding:12px;border-radius:10px;margin:12px 0}
.cm-container p[role=alert]{color:#a22e43}
@container(max-width:550px){
.cm-grid{grid-template-columns:1fr 1fr;gap:9px}
.cm-container .cm-grid button,.cm-box{padding:12px}
.cm-container article{padding:10px 0}
.cm-filters select{width:100%}
.cm-container button{font-size:13px;padding:9px}
.cm-head{padding:16px}
.cm-person{gap:8px}
.cm-container h2{font-size:17px}
}
@container(max-width:310px){.cm-grid{grid-template-columns:1fr}}
`;
