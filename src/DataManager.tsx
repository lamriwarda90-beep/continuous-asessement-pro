import React, { useState, useRef } from "react";

import {
  DEFAULT_CRITERIA,
  defaultSettings,
  validCriteria,
  TermSettings,
} from "./AssessmentSettings";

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

type SchoolClass = {
  id: string;
  name: string;
  pupils: Pupil[];
};

type AcademicMark = {
  test: string;
  exam: string;
};

type AcademicRegister = Record<string, AcademicMark>;

type Props = {
  classes: SchoolClass[];
  setClasses: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
  term: string;
  settings?: TermSettings;
  setSettings?: React.Dispatch<React.SetStateAction<TermSettings>>;
};

const TERMS = ["Term 1", "Term 2", "Term 3"];

const ACADEMIC_KEY = "assessment-pro-academic-v1";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

// ==========================================
// FILE DOWNLOAD
// ==========================================

function download(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename.replace(/[<>:"/\\|?*]/g, "-");

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string | number) {
  let text = String(value);

  if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCSV(rows: (string | number)[][], filename: string) {
  const content =
    "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

  download(content, filename, "text/csv;charset=utf-8");
}

// ==========================================
// ACADEMIC MARK VALIDATION
// ==========================================

function validMark(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= 20
  );
}

function validAcademicRegister(data: unknown): data is AcademicRegister {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }
  if (data === null) return false;
  return Object.entries(data).every(([key, value]) => {
    try {
      const parsed = JSON.parse(key);

      if (
        !Array.isArray(parsed) ||
        parsed.length !== 2 ||
        typeof parsed[0] !== "string" ||
        !parsed[0].trim() ||
        !TERMS.includes(parsed[1])
      ) {
        return false;
      }

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return false;
      }

      const mark = value as AcademicMark;

      return (
        (mark.test === "" || validMark(mark.test)) &&
        (mark.exam === "" || validMark(mark.exam))
      );
    } catch {
      return false;
    }
  });
}

function loadAcademicRegister(): AcademicRegister {
  const raw = localStorage.getItem(ACADEMIC_KEY);

  if (raw === null) return {};

  const data = JSON.parse(raw);

  if (!validAcademicRegister(data)) {
    throw new Error("Invalid academic register format.");
  }

  return data;
}

function filterAcademicRegister(
  register: AcademicRegister,
  classes: SchoolClass[]
): AcademicRegister {
  const pupilIds = new Set(classes.flatMap((c) => c.pupils.map((p) => p.id)));

  const result: AcademicRegister = {};

  Object.entries(register).forEach(([key, value]) => {
    const [pupilId] = JSON.parse(key);

    if (pupilIds.has(pupilId)) {
      result[key] = {
        test: value.test,
        exam: value.exam,
      };
    }
  });

  return result;
}

// ==========================================
// CSV IMPORT
// ==========================================

function parseCSV(text: string) {
  const clean = text.replace(/^\uFEFF/, "");

  const firstLine = clean.split(/\r?\n/)[0] || "";

  const separators = [",", ";", "\t"];

  const delimiter = separators.sort(
    (a, b) => firstLine.split(b).length - firstLine.split(a).length
  )[0];

  const rows: string[][] = [];

  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];

    if (ch === '"') {
      if (quoted && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && clean[i + 1] === "\n") {
        i++;
      }

      row.push(cell.trim());

      if (row.some(Boolean)) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (quoted) {
    throw new Error("Invalid CSV");
  }

  row.push(cell.trim());

  if (row.some(Boolean)) {
    rows.push(row);
  }

  return rows;
}

// ==========================================
// BACKUP VALIDATION
// ==========================================

function validSettings(data: unknown): data is TermSettings {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  const config = data as TermSettings;

  return TERMS.every((term) => validCriteria(config[term]));
}

function validClasses(
  data: unknown,
  settings: TermSettings
): data is SchoolClass[] {
  if (!Array.isArray(data)) {
    return false;
  }

  const classIds = new Set<string>();
  const pupilIds = new Set<string>();

  return data.every((c) => {
    if (
      !c ||
      typeof c.id !== "string" ||
      !c.id.trim() ||
      typeof c.name !== "string" ||
      !c.name.trim() ||
      classIds.has(c.id) ||
      !Array.isArray(c.pupils)
    ) {
      return false;
    }

    classIds.add(c.id);

    return c.pupils.every((p: Pupil) => {
      if (
        !p ||
        typeof p.id !== "string" ||
        !p.id.trim() ||
        typeof p.name !== "string" ||
        !p.name.trim() ||
        pupilIds.has(p.id) ||
        !Array.isArray(p.records)
      ) {
        return false;
      }

      pupilIds.add(p.id);

      return p.records.every((r) => {
        if (
          !r ||
          typeof r.criterion !== "string" ||
          typeof r.positive !== "boolean" ||
          typeof r.date !== "string" ||
          !Number.isFinite(Date.parse(r.date)) ||
          !TERMS.includes(r.term)
        ) {
          return false;
        }

        return settings[r.term].some((c) => c.id === r.criterion);
      });
    });
  });
}

const DIAGNOSTIC_KEY = "assessment-pro-diagnostic-v1";
const SEATING_PREFIX = "assessment-pro-seating-";
const objectRecord = (v: any): boolean =>
  !!v && typeof v === "object" && !Array.isArray(v);
function seatingKeys(): string[] {
  return Object.keys(localStorage).filter((k) => k.startsWith(SEATING_PREFIX));
}
function validSeating(v: any): boolean {
  return (
    objectRecord(v) &&
    Number.isInteger(v.rows) &&
    v.rows >= 1 &&
    v.rows <= 12 &&
    Number.isInteger(v.columns) &&
    v.columns >= 1 &&
    v.columns <= 5 &&
    [1, 2].includes(v.seatsPerDesk) &&
    objectRecord(v.seats) &&
    Object.entries(v.seats).every(([k, id]) => {
      const m = /^(\d+)-(\d+)-(\d+)$/.exec(k);
      return (
        !!m &&
        +m[1] < v.rows &&
        +m[2] < v.columns &&
        +m[3] < v.seatsPerDesk &&
        typeof id === "string"
      );
    })
  );
}
function validDiagnostics(v: any): boolean {
  return (
    objectRecord(v) &&
    Object.entries(v).every(([key, d]: [string, any]) => {
      let parts: any;
      try {
        parts = JSON.parse(key);
      } catch {
        return false;
      }
      if (
        !Array.isArray(parts) ||
        parts.length !== 3 ||
        typeof parts[0] !== "string" ||
        !TERMS.includes(parts[1]) ||
        typeof parts[2] !== "string"
      )
        return false;
      if (
        !objectRecord(d) ||
        !Array.isArray(d.tasks) ||
        !objectRecord(d.scores)
      )
        return false;
      const ids = new Set<string>();
      for (const t of d.tasks) {
        if (
          !objectRecord(t) ||
          typeof t.id !== "string" ||
          ids.has(t.id) ||
          typeof t.title !== "string" ||
          typeof t.competency !== "string" ||
          !Number.isFinite(t.max) ||
          t.max <= 0
        )
          return false;
        ids.add(t.id);
      }
      return Object.values(d.scores).every(
        (row: any) =>
          objectRecord(row) &&
          Object.entries(row).every(([id, score]) => {
            const task = d.tasks.find((t: any) => t.id === id);
            return (
              !!task &&
              typeof score === "string" &&
              (score === "" ||
                (score.trim() !== "" &&
                  Number.isFinite(Number(score)) &&
                  Number(score) >= 0 &&
                  Number(score) <= task.max))
            );
          })
      );
    })
  );
}
function readExtraData() {
  const diagnostic = JSON.parse(localStorage.getItem(DIAGNOSTIC_KEY) ?? "{}");
  const seating = Object.fromEntries(
    seatingKeys().map((k) => [k, JSON.parse(localStorage.getItem(k) ?? "null")])
  );
  if (
    !validDiagnostics(diagnostic) ||
    !Object.values(seating).every(validSeating)
  )
    throw new Error("Invalid diagnostic or seating data.");
  return { diagnostic, seating };
}

// ==========================================
// MAIN DATA CENTRE
// ==========================================

export default function DataManager({
  classes,
  setClasses,
  term,
  settings,
  setSettings,
}: Props) {
  const configuration = settings || defaultSettings();

  const criteria = (configuration[term] || DEFAULT_CRITERIA).filter(
    (c) => !c.archived
  );

  const [classId, setClassId] = useState("");

  const [message, setMessage] = useState("");

  const [messageType, setMessageType] = useState("info");

  const [preview, setPreview] = useState<string[]>([]);

  const [reportType, setReportType] = useState<
    "assessment" | "academic" | "annual" | ""
  >("");

  const [teacher, setTeacher] = useState("");

  const [school, setSchool] = useState("");

  const [academicYear, setAcademicYear] = useState("");

  const [busy, setBusy] = useState(false);

  const [revision, setRevision] = useState(0);

  const reportRef = useRef<HTMLElement>(null);

  const importTarget = useRef("");

  const currentClass = classes.find((c) => c.id === classId) || classes[0];

  const totalPupils = classes.reduce((sum, c) => sum + c.pupils.length, 0);

  const totalRecords = classes.reduce(
    (sum, c) => sum + c.pupils.reduce((n, p) => n + p.records.length, 0),
    0
  );

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

  let academicRegister: AcademicRegister = {};
  let academicError = false;

  try {
    academicRegister = filterAcademicRegister(loadAcademicRegister(), classes);
  } catch {
    academicError = true;
  }

  function notify(text: string, type = "info") {
    setMessage(text);
    setMessageType(type);
  }

  // ==========================================
  // CONTINUOUS ASSESSMENT
  // ==========================================

  function calculate(pupil: Pupil, selectedTerm = term) {
    const active = (configuration[selectedTerm] || DEFAULT_CRITERIA).filter(
      (c) => !c.archived
    );

    const weight = active.reduce((sum, c) => sum + c.weight, 0);

    let total = 0;
    let covered = 0;
    let assessedCount = 0;

    const marks = active.map((c) => {
      const records = pupil.records.filter(
        (r) => r.criterion === c.id && r.term === selectedTerm
      );

      if (!records.length) {
        return "";
      }

      const positives = records.filter((r) => r.positive).length;

      const mark = (positives / records.length) * c.weight;

      total += mark;
      covered += c.weight;
      assessedCount++;

      return mark.toFixed(2);
    });

    const complete =
      active.length > 0 &&
      assessedCount === active.length &&
      Math.abs(weight - 20) < 0.000001;

    const coverage = weight
      ? complete
        ? 100
        : Math.min(99.99, Number(((covered / weight) * 100).toFixed(2)))
      : 0;

    return {
      marks,
      coverage,
      complete,
      rawFinal: complete ? total : null,
      provisional: covered ? ((total / covered) * 20).toFixed(2) : "",
      final: complete ? total.toFixed(2) : "",
    };
  }

  // ==========================================
  // ACADEMIC RESULTS
  // ==========================================

  function academicResult(
    pupil: Pupil,
    selectedTerm = term,
    register = academicRegister
  ) {
    const assessment = calculate(pupil, selectedTerm);

    const key = JSON.stringify([pupil.id, selectedTerm]);

    const entry = register[key];

    const test = validMark(entry?.test) ? Number(entry.test) : null;

    const exam = validMark(entry?.exam) ? Number(entry.exam) : null;

    const ca = assessment.rawFinal;

    const average =
      ca !== null && test !== null && exam !== null
        ? ((ca + test) / 2 + exam * 2) / 3
        : null;

    return {
      ca,
      test,
      exam,
      average,
      coverage: assessment.coverage,
      provisionalCA: assessment.provisional,
      status:
        average === null ? "Incomplete" : average >= 10 ? "Passed" : "Below 10",
    };
  }

  function annualResult(pupil: Pupil, register = academicRegister) {
    const results = TERMS.map((t) => academicResult(pupil, t, register));

    const averages = results.map((r) => r.average);

    const complete = averages.every((a) => a !== null);

    const average = complete
      ? averages.reduce<number>((sum, a) => sum + (a ?? 0), 0) / 3
      : null;

    return {
      averages,
      average,
      status:
        average === null ? "Incomplete" : average >= 10 ? "Passed" : "Below 10",
    };
  }

  function format(value: number | null, empty = "—") {
    return value === null ? empty : value.toFixed(2);
  }

  const allPupils = classes.flatMap((c) => c.pupils);

  const academicCompleted = allPupils.filter(
    (p) => academicResult(p).average !== null
  ).length;

  const totalTests = Object.values(academicRegister).filter((r) =>
    validMark(r.test)
  ).length;

  const totalExams = Object.values(academicRegister).filter((r) =>
    validMark(r.exam)
  ).length;

  const selectedResults =
    currentClass?.pupils.map((p) => academicResult(p)) || [];

  const completedResults = selectedResults.filter((r) => r.average !== null);

  const classAverage = completedResults.length
    ? completedResults.reduce((sum, r) => sum + (r.average ?? 0), 0) /
      completedResults.length
    : null;

  const successRate = completedResults.length
    ? (completedResults.filter((r) => r.average !== null && r.average >= 10)
        .length /
        completedResults.length) *
      100
    : null;

  // ==========================================
  // IMPORT PUPILS
  // ==========================================

  async function readPupils(file?: File) {
    if (!file || !currentClass) return;

    setPreview([]);

    const targetId = currentClass.id;

    importTarget.current = targetId;

    try {
      const rows = parseCSV(await file.text());

      if (!rows.length) {
        notify("The file is empty.", "error");
        return;
      }

      const normalise = (s: string) =>
        s
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim();

      const headers = rows[0].map(normalise);

      const fullIndex = headers.findIndex((h) =>
        [
          "name",
          "full name",
          "fullname",
          "pupil",
          "student",
          "nom complet",
          "nom et prenom",
          "الاسم الكامل",
          "الاسم واللقب",
          "اللقب والاسم",
        ].includes(h)
      );

      const firstIndex = headers.findIndex((h) =>
        ["first name", "firstname", "prenom", "الاسم"].includes(h)
      );

      const lastIndex = headers.findIndex((h) =>
        ["last name", "lastname", "surname", "nom", "اللقب"].includes(h)
      );

      let names: string[];

      if (fullIndex >= 0) {
        names = rows.slice(1).map((r) => r[fullIndex] || "");
      } else if (firstIndex >= 0 || lastIndex >= 0) {
        names = rows
          .slice(1)
          .map((r) =>
            [r[lastIndex] || "", r[firstIndex] || ""].filter(Boolean).join(" ")
          );
      } else if (rows.every((r) => r.length === 1)) {
        names = rows.map((r) => r[0] || "");
      } else {
        notify(
          "Column names not recognised. Use Full Name or separate Nom and Prénom columns.",
          "error"
        );
        return;
      }

      names = names.map((n) => n.trim()).filter(Boolean);

      const unique = new Map<string, string>();

      names.forEach((name) => {
        const key = name.toLowerCase();

        if (!unique.has(key)) {
          unique.set(key, name);
        }
      });

      const result = Array.from(unique.values());

      if (importTarget.current !== targetId) {
        return;
      }

      setPreview(result);

      notify(`${result.length} pupil names ready for review.`);
    } catch {
      notify("Unable to read this CSV file.", "error");
    }
  }

  function importPupils() {
    if (busy) return;
    if (
      !currentClass ||
      !preview.length ||
      importTarget.current !== currentClass.id
    ) {
      notify("Select a class and a CSV file first.", "error");
      return;
    }

    const existing = new Set(
      currentClass.pupils.map((p) => p.name.trim().toLowerCase())
    );

    const newPupils = preview
      .filter((name) => !existing.has(name.toLowerCase()))
      .map((name) => ({
        id: uid(),
        name,
        records: [],
      }));

    if (!newPupils.length) {
      notify("All these names already exist.");
      return;
    }

    setClasses((old) =>
      old.map((c) =>
        c.id === currentClass.id
          ? {
              ...c,
              pupils: [...c.pupils, ...newPupils],
            }
          : c
      )
    );

    notify(
      `${newPupils.length} pupils imported. ${
        preview.length - newPupils.length
      } duplicates skipped.`,
      "success"
    );

    setPreview([]);
  }

  // ==========================================
  // EXPORT CONTINUOUS ASSESSMENT
  // ==========================================

  function exportMarks(allClasses = false) {
    const selected = allClasses ? classes : currentClass ? [currentClass] : [];

    if (!selected.some((c) => c.pupils.length)) {
      notify("There are no pupils to export.", "error");
      return;
    }

    const rows: (string | number)[][] = [
      [
        "Class",
        "Pupil",
        "Term",
        ...criteria.map((c) => `${c.name} /${c.weight}`),
        "Provisional CA /20",
        "Final CA /20",
        "Coverage %",
        "Status",
      ],
    ];

    selected.forEach((c) => {
      c.pupils.forEach((p) => {
        const result = calculate(p);

        rows.push([
          c.name,
          p.name,
          term,
          ...result.marks,
          result.provisional,
          result.final,
          result.coverage,
          result.complete ? "Calculated" : "Incomplete",
        ]);
      });
    });

    downloadCSV(
      rows,
      `Assessment-${
        allClasses ? "All-Classes" : currentClass?.name
      }-${term}.csv`
    );

    notify("Continuous assessment export prepared.", "success");
  }

  // ==========================================
  // EXPORT ACADEMIC RESULTS
  // ==========================================

  function exportAcademic(allClasses = false, annual = false) {
    const selected = allClasses ? classes : currentClass ? [currentClass] : [];

    if (!selected.some((c) => c.pupils.length)) {
      notify("There are no pupils to export.", "error");
      return;
    }

    try {
      const register = loadAcademicRegister();

      const rows: (string | number)[][] = annual
        ? [
            [
              "Class",
              "Pupil",
              "Term 1 Average /20",
              "Term 2 Average /20",
              "Term 3 Average /20",
              "Annual Average /20",
              "Status",
            ],
          ]
        : [
            [
              "Class",
              "Pupil",
              "Term",
              "Final CA /20",
              "Test /20",
              "Exam /20",
              "English Average /20",
              "CA Coverage %",
              "Status",
            ],
          ];

      selected.forEach((c) => {
        c.pupils.forEach((p) => {
          if (annual) {
            const result = annualResult(p, register);

            rows.push([
              c.name,
              p.name,
              ...result.averages.map((a) => format(a, "")),
              format(result.average, ""),
              result.status,
            ]);
          } else {
            const result = academicResult(p, term, register);

            rows.push([
              c.name,
              p.name,
              term,
              format(result.ca, ""),
              format(result.test, ""),
              format(result.exam, ""),
              format(result.average, ""),
              result.coverage,
              result.status,
            ]);
          }
        });
      });

      downloadCSV(
        rows,
        `English-${annual ? "Annual" : term}-${
          allClasses ? "All-Classes" : currentClass?.name
        }.csv`
      );

      notify(
        annual
          ? "Annual English results export prepared."
          : "Academic results export prepared.",
        "success"
      );
    } catch {
      notify(
        "Unable to read the academic register. No data was changed.",
        "error"
      );
    }
  }

  // ==========================================
  // VERSION 3 BACKUP
  // ==========================================

  const backupBusy = useRef(false);
  async function backup() {
    if (backupBusy.current) return;
    backupBusy.current = true;
    setBusy(true);
    try {
      const register = loadAcademicRegister();
      if (
        !validSettings(configuration) ||
        !validClasses(classes, configuration)
      )
        throw new Error("Invalid assessment data.");
      const extra = readExtraData();
      const data = {
        app: "Assessment Pro",
        version: 4,
        exportedAt: new Date().toISOString(),
        settings: configuration,
        classes,
        academicRegister: register,
        ...extra,
      };
      download(
        JSON.stringify(data, null, 2),
        `Assessment-Pro-V4-Backup-${data.exportedAt.slice(0, 10)}.json`,
        "application/json"
      );
      notify(
        `Backup V4 prepared: ${
          classes.length
        } classes, ${totalPupils} pupils, ${totalRecords} observations, ${
          Object.keys(extra.seating).length
        } seating plans and ${
          Object.keys(extra.diagnostic).length
        } diagnostic assessments.`,
        "success"
      );
    } catch (e) {
      notify(
        "Backup cancelled: " +
          (e instanceof Error ? e.message : "Storage error."),
        "error"
      );
    } finally {
      backupBusy.current = false;
      setBusy(false);
    }
  }

  async function restore(file?: File) {
    if (!file || backupBusy.current) return;
    backupBusy.current = true;
    setBusy(true);
    try {
      if (file.size > 30 * 1024 * 1024)
        throw new Error("Backup exceeds 30 MB.");
      const data = JSON.parse(await file.text());
      if (
        !data ||
        data.app !== "Assessment Pro" ||
        ![1, 2, 3, 4].includes(data.version)
      )
        throw new Error("Incompatible backup.");
      const config = data.version === 1 ? defaultSettings() : data.settings;
      if (!validSettings(config) || !validClasses(data.classes, config))
        throw new Error("Invalid classes, observations or criteria.");
      if (
        !setSettings &&
        JSON.stringify(config) !== JSON.stringify(configuration)
      )
        throw new Error(
          "Settings cannot be restored in this application version."
        );
      const academic = data.version >= 3 ? data.academicRegister : {};
      if (!validAcademicRegister(academic))
        throw new Error("Invalid academic register.");
      const diagnostic = data.version === 4 ? data.diagnostic : {};
      const seating = data.version === 4 ? data.seating : {};
      if (
        !validDiagnostics(diagnostic) ||
        !objectRecord(seating) ||
        !Object.entries(seating).every(
          ([k, v]) =>
            k.startsWith(SEATING_PREFIX) &&
            k.length > SEATING_PREFIX.length &&
            validSeating(v)
        )
      )
        throw new Error("Invalid diagnostic or seating records.");
      const count = data.classes.reduce(
        (n: number, c: SchoolClass) => n + c.pupils.length,
        0
      );
      const date =
        typeof data.exportedAt === "string" &&
        Number.isFinite(Date.parse(data.exportedAt))
          ? new Date(data.exportedAt).toLocaleString()
          : "Unknown";
      if (
        !window.confirm(
          `Restore backup V${data.version}?\nDate: ${date}\nClasses: ${
            data.classes.length
          }\nPupils: ${count}\nSeating plans: ${
            Object.keys(seating).length
          }\nDiagnostic assessments: ${
            Object.keys(diagnostic).length
          }\n\nAll current assessment data will be replaced. ${
            data.version < 4
              ? "Older backups will clear seating and diagnostic records. "
              : ""
          }${
            data.version < 3 ? "Test and exam marks will also be cleared. " : ""
          }Download a current backup first. Close other app tabs before restoring.`
        )
      ) {
        notify("Restoration cancelled.");
        return;
      }
      const next = new Map<string, string | null>([
        ["assessment-pro-v1", JSON.stringify(data.classes)],
        ["assessment-pro-settings-v1", JSON.stringify(config)],
        [ACADEMIC_KEY, JSON.stringify(academic)],
        [DIAGNOSTIC_KEY, JSON.stringify(diagnostic)],
      ]);
      seatingKeys().forEach((k) => next.set(k, null));
      Object.entries(seating).forEach(([k, v]) =>
        next.set(k, JSON.stringify(v))
      );
      const previous = new Map(
        Array.from(next.keys()).map(
          (k) => [k, localStorage.getItem(k)] as const
        )
      );
      const write = (k: string, v: string | null) =>
        v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
      try {
        next.forEach((v, k) => write(k, v));
        next.forEach((v, k) => {
          if (localStorage.getItem(k) !== v)
            throw new Error("Verification failed.");
        });
      } catch {
        let failed = false;
        previous.forEach((v, k) => {
          try {
            write(k, v);
          } catch {
            failed = true;
          }
        });
        notify(
          failed
            ? "Restore failed and rollback was incomplete. Recover using your previous backup."
            : "Restore failed. Previous storage values restored.",
          "error"
        );
        return;
      }
      setSettings?.(config);
      setClasses(data.classes);
      setClassId("");
      setPreview([]);
      setReportType("");
      importTarget.current = "";
      setRevision((old) => old + 1);
      notify(
        `Backup V${data.version} restored. ${count} pupils, ${
          Object.keys(seating).length
        } seating plans and ${
          Object.keys(diagnostic).length
        } diagnostic assessments.`,
        "success"
      );
    } catch (e) {
      notify(
        "Restore cancelled: " +
          (e instanceof Error ? e.message : "Invalid file."),
        "error"
      );
    } finally {
      backupBusy.current = false;
      setBusy(false);
    }
  }

  // ==========================================
  // PRINTABLE REPORTS
  // ==========================================

  function openReport(
    type: "assessment" | "academic" | "annual",
    print = false
  ) {
    if (!currentClass?.pupils.length) {
      notify("Select a class containing pupils.", "error");
      return;
    }

    if (type !== "assessment" && academicError) {
      notify("Academic data could not be read.", "error");
      return;
    }

    setReportType(type);

    setTimeout(() => {
      if (print) {
        window.print();
      } else {
        reportRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }, 150);
  }

  function statusClass(value: number | null) {
    return value === null ? "dm-pending" : value >= 10 ? "dm-pass" : "dm-fail";
  }

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="data-centre dm-v3" data-revision={revision}>
      <style>{dataCSS}</style>

      <section className="data-banner">
        <small>ASSESSMENT PRO · VERSION 10.1</small>

        <h1>Data Centre</h1>

        <p>
          Your assessment records and academic results, organised in one place.
        </p>

        <span className="dm-banner-label">Backup format V4</span>
      </section>

      {academicError && (
        <div className="dm-alert">
          Academic marks could not be read. Academic exports and new backups are
          disabled until the register is valid. Existing data has not been
          changed.
        </div>
      )}

      {/* LIVE STATISTICS */}

      <div className="data-stats">
        <div className="data-stat">
          <span>🏫</span>
          <strong>{classes.length}</strong>
          Classes
        </div>

        <div className="data-stat">
          <span>👥</span>
          <strong>{totalPupils}</strong>
          Pupils
        </div>

        <div className="data-stat">
          <span>✓</span>
          <strong>{totalRecords}</strong>
          Observations
        </div>

        <div className="data-stat">
          <span>📝</span>
          <strong>{academicError ? "—" : totalTests}</strong>
          Saved test marks
        </div>

        <div className="data-stat">
          <span>📚</span>
          <strong>{academicError ? "—" : totalExams}</strong>
          Saved exam marks
        </div>

        <div className="data-stat">
          <span>🎓</span>
          <strong>{academicError ? "—" : academicCompleted}</strong>
          Completed · {term}
        </div>
      </div>

      {/* CLASS SELECTION */}

      <section className="panel dm-selection">
        <div className="dm-section-heading">
          <div>
            <small>WORKING CLASS</small>
            <h3>Select a class</h3>
          </div>

          <span className="dm-term">{term}</span>
        </div>

        <select
          value={currentClass?.id || ""}
          onChange={(e) => {
            setClassId(e.target.value);
            setReportType("");
            setPreview([]);
            importTarget.current = "";
          }}
        >
          {!classes.length && <option value="">No classes available</option>}

          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <div className="data-config">
          <h4>Current Assessment Configuration</h4>

          <div className="data-criteria-list">
            {criteria.map((c) => (
              <span key={c.id} className="data-criterion-chip">
                {c.name} /{c.weight}
              </span>
            ))}
          </div>

          <p>
            {criteria.length} active criteria
            {" · Total: "}
            <strong>
              {Number(totalWeight.toFixed(4))}
              /20
            </strong>
          </p>
        </div>

        <div className="dm-class-summary">
          <div>
            <small>English average</small>
            <strong>{format(classAverage)}</strong>
          </div>

          <div>
            <small>Success rate</small>
            <strong>
              {successRate === null ? "—" : successRate.toFixed(1) + "%"}
            </strong>
          </div>

          <div>
            <small>Completed results</small>
            <strong>
              {completedResults.length}/{currentClass?.pupils.length || 0}
            </strong>
          </div>
        </div>

        <small className="dm-note">
          Academic statistics use completed results only.
        </small>
      </section>

      {message && (
        <div className={"data-message dm-message-" + messageType} role="status">
          <span>{message}</span>

          <button onClick={() => setMessage("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      <div className="data-grid">
        {/* IMPORT PUPILS */}

        <section className="data-card">
          <div className="data-icon">📥</div>

          <h3>Import Pupils</h3>

          <p>
            Import pupil names from a CSV file. Review the list before adding
            pupils to your selected class.
          </p>

          <input
            type="file"
            accept=".csv,.txt,text/csv"
            disabled={!currentClass || busy}
            onChange={(e) => {
              readPupils(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <button
            className="data-btn secondary"
            onClick={() =>
              download(
                "\uFEFFFull Name\r\nExample Pupil 1\r\nExample Pupil 2",
                "Pupil-Import-Template.csv",
                "text/csv;charset=utf-8"
              )
            }
          >
            Download CSV template
          </button>

          {preview.length > 0 && (
            <>
              <h4>Preview ({preview.length} names)</h4>

              <div className="data-preview">
                {preview.map((name, i) => (
                  <div key={i}>
                    {i + 1}. {name}
                  </div>
                ))}
              </div>

              <button className="data-btn green" onClick={importPupils}>
                Confirm import
              </button>

              <button
                className="data-btn secondary"
                onClick={() => {
                  setPreview([]);
                  importTarget.current = "";
                }}
              >
                Cancel
              </button>
            </>
          )}
        </section>

        {/* CONTINUOUS ASSESSMENT EXPORT */}

        <section className="data-card">
          <div className="data-icon">📊</div>

          <h3>Export Assessment Marks</h3>

          <p>
            Export criterion marks, provisional and final continuous assessment
            marks and assessment coverage.
          </p>

          <div className="dm-info">Selected period: {term}</div>

          <button
            className="data-btn green"
            disabled={!currentClass?.pupils.length}
            onClick={() => exportMarks(false)}
          >
            Export selected class
          </button>

          <button
            className="data-btn secondary"
            disabled={!totalPupils}
            onClick={() => exportMarks(true)}
          >
            Export all classes
          </button>
        </section>

        {/* ACADEMIC RESULTS EXPORT */}

        <section className="data-card dm-academic-card">
          <div className="data-icon">🎓</div>

          <span className="dm-feature-label">VERSION 10</span>

          <h3>Export Academic Results</h3>

          <p>
            Export continuous assessment, test and exam marks together with each
            pupil's English subject average.
          </p>

          <div className="dm-formula">[(CA + Test) ÷ 2 + (Exam × 2)] ÷ 3</div>

          <button
            className="data-btn green"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => exportAcademic(false, false)}
          >
            Export selected class
          </button>

          <button
            className="data-btn secondary"
            disabled={academicError || !totalPupils}
            onClick={() => exportAcademic(true, false)}
          >
            Export all classes
          </button>

          <small className="dm-note">
            Includes success status and incomplete results.
          </small>
        </section>

        {/* ANNUAL RESULTS */}

        <section className="data-card">
          <div className="data-icon">📅</div>

          <h3>Export Annual Results</h3>

          <p>
            Combine the English subject averages of all three terms into one
            annual results register.
          </p>

          <div className="dm-formula">(Term 1 + Term 2 + Term 3) ÷ 3</div>

          <button
            className="data-btn"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => exportAcademic(false, true)}
          >
            Annual results · Selected class
          </button>

          <button
            className="data-btn secondary"
            disabled={academicError || !totalPupils}
            onClick={() => exportAcademic(true, true)}
          >
            Annual results · All classes
          </button>

          <small className="dm-note">
            All three term averages must be complete.
          </small>
        </section>

        {/* BACKUP */}

        <section className="data-card dm-backup-card">
          <div className="data-icon">🛡️</div>

          <span className="dm-feature-label">BACKUP V4</span>

          <h3>Backup Your Data</h3>

          <p>
            Download one JSON file containing assessment, academic, seating and
            diagnostic data.
          </p>

          <div className="dm-backup-list">
            {[
              "All classes and pupils",
              "All assessment observations",
              "Custom assessment criteria",
              "Adjustable criterion weights",
              "Archived criteria",
              "All three term configurations",
              "Test marks for all terms",
              "Exam marks for all terms",
              "Classroom seating plans",
              "Competency diagnostic records",
            ].map((item) => (
              <div key={item}>
                <span>✓</span>
                {item}
              </div>
            ))}
          </div>

          <button
            className="data-btn green"
            disabled={academicError || busy}
            onClick={backup}
          >
            Download Version 4 backup
          </button>

          <small className="dm-note">
            Subject averages are recalculated automatically from the saved
            marks. Seating plans and diagnostic records are included. JSON
            backups are not encrypted.
          </small>
        </section>

        {/* RESTORE */}

        <section className="data-card">
          <div className="data-icon">🔄</div>

          <h3>Restore Backup</h3>

          <p>
            Recover your classes, assessment observations, settings and academic
            marks from a compatible JSON file.
          </p>

          <div className="dm-versions">
            <span>V1</span>
            <span>V2</span>
            <span>V3</span>
            <span>V4</span>
          </div>

          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {busy && <p>Validating backup file...</p>}

          <div className="dm-alert">
            Restoration replaces current data. Download a fresh backup first. V4
            restores seating and diagnostics. Older backups clear these modules.
            Older backups do not contain academic marks.
          </div>
        </section>

        {/* CONTINUOUS ASSESSMENT REPORT */}

        <section className="data-card">
          <div className="data-icon">📋</div>

          <h3>Continuous Assessment Report</h3>

          <p>
            Generate a professional report containing your customised assessment
            criteria, marks and coverage.
          </p>

          <button
            className="data-btn"
            disabled={!currentClass?.pupils.length}
            onClick={() => openReport("assessment")}
          >
            Preview assessment report
          </button>

          <button
            className="data-btn secondary"
            disabled={!currentClass?.pupils.length}
            onClick={() => openReport("assessment", true)}
          >
            Print / Save as PDF
          </button>
        </section>

        {/* ACADEMIC REPORT */}

        <section className="data-card">
          <div className="data-icon">🖨️</div>

          <h3>Academic Results Report</h3>

          <p>
            Prepare a printable English marks register for your selected class
            and term.
          </p>

          <button
            className="data-btn"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => openReport("academic")}
          >
            Preview academic report
          </button>

          <button
            className="data-btn secondary"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => openReport("academic", true)}
          >
            Print / Save as PDF
          </button>
        </section>

        {/* ANNUAL REPORT */}

        <section className="data-card">
          <div className="data-icon">📑</div>

          <h3>Annual Results Report</h3>

          <p>
            View each pupil's three term averages and annual English average in
            one printable document.
          </p>

          <button
            className="data-btn"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => openReport("annual")}
          >
            Preview annual report
          </button>

          <button
            className="data-btn secondary"
            disabled={academicError || !currentClass?.pupils.length}
            onClick={() => openReport("annual", true)}
          >
            Print / Save as PDF
          </button>
        </section>

        {/* LOCAL STORAGE */}

        <section className="data-card">
          <div className="data-icon">💾</div>

          <h3>Local Storage & Privacy</h3>

          <div className="dm-storage-row">
            <span>Storage</span>
            <strong>Local browser</strong>
          </div>

          <div className="dm-storage-row">
            <span>Cloud synchronisation</span>
            <strong>Not enabled</strong>
          </div>

          <div className="dm-storage-row">
            <span>AI services</span>
            <strong>Not required</strong>
          </div>

          <div className="dm-storage-row">
            <span>Backup format</span>
            <strong>Version 4</strong>
          </div>

          <p>
            Your pupil records are not sent to an AI service by this module. CSV
            exports and printed reports are not encrypted.
          </p>

          <p>
            Clearing browser data may erase your records. Keep regular backups
            in a secure location.
          </p>
        </section>
      </div>

      {/* REPORT PERSONALISATION */}

      <section className="dm-report-settings">
        <h3>Personalise Your Reports</h3>

        <p>These details will appear on printed reports. They are optional.</p>

        <div className="dm-fields">
          <label>
            Teacher's name
            <input
              value={teacher}
              placeholder="Teacher's full name"
              onChange={(e) => setTeacher(e.target.value)}
            />
          </label>

          <label>
            School
            <input
              value={school}
              placeholder="School name"
              onChange={(e) => setSchool(e.target.value)}
            />
          </label>

          <label>
            Academic year
            <input
              value={academicYear}
              placeholder="2026–2027"
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </label>
        </div>
      </section>

      {/* PRINTABLE REPORT */}

      {reportType && currentClass && (
        <section id="assessment-print" className="data-report" ref={reportRef}>
          <div className="dm-report-toolbar no-print">
            <button onClick={() => setReportType("")}>× Close preview</button>

            <button onClick={() => window.print()}>Print / Save as PDF</button>
          </div>

          <div className="dm-report-heading">
            <p>People's Democratic Republic of Algeria</p>

            <p>Ministry of National Education</p>

            {school && <h3>{school}</h3>}

            <h2>
              {reportType === "assessment"
                ? "Continuous Assessment Report"
                : reportType === "annual"
                ? "Annual English Results"
                : "English Academic Results"}
            </h2>
          </div>

          <div className="dm-report-details">
            <div>
              <strong>Teacher:</strong> {teacher || "........................"}
            </div>

            <div>
              <strong>Academic year:</strong>{" "}
              {academicYear || "........................"}
            </div>

            <div>
              <strong>Class:</strong> {currentClass.name}
            </div>

            <div>
              <strong>Period:</strong>{" "}
              {reportType === "annual" ? "Full academic year" : term}
            </div>

            <div>
              <strong>Subject:</strong> English
            </div>

            <div>
              <strong>Number of pupils:</strong> {currentClass.pupils.length}
            </div>
          </div>

          {/* ASSESSMENT TABLE */}

          {reportType === "assessment" && (
            <>
              <table>
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Pupil</th>

                    {criteria.map((c) => (
                      <th key={c.id}>
                        {c.name} /{c.weight}
                      </th>
                    ))}

                    <th>Provisional /20</th>
                    <th>Final /20</th>
                    <th>Coverage</th>
                  </tr>
                </thead>

                <tbody>
                  {currentClass.pupils.map((p, i) => {
                    const result = calculate(p);

                    return (
                      <tr key={p.id}>
                        <td>{i + 1}</td>

                        <td>{p.name}</td>

                        {result.marks.map((mark, j) => (
                          <td key={criteria[j].id}>{mark || "—"}</td>
                        ))}

                        <td>{result.provisional || "—"}</td>

                        <td>
                          <strong>{result.final || "—"}</strong>
                        </td>

                        <td>{result.coverage}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <p className="dm-report-note">
                Final marks require assessment of all {criteria.length} active
                criteria. Provisional marks use assessed criteria only. Archived
                criteria are excluded.
              </p>
            </>
          )}

          {/* ACADEMIC TABLE */}

          {reportType === "academic" && (
            <>
              <table>
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Pupil's full name</th>
                    <th>CA /20</th>
                    <th>Test /20</th>
                    <th>Exam /20</th>
                    <th>Average /20</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {currentClass.pupils.map((p, i) => {
                    const result = academicResult(p);

                    return (
                      <tr key={p.id}>
                        <td>{i + 1}</td>

                        <td>{p.name}</td>

                        <td>{format(result.ca)}</td>

                        <td>{format(result.test)}</td>

                        <td>{format(result.exam)}</td>

                        <td className={statusClass(result.average)}>
                          <strong>{format(result.average)}</strong>
                        </td>

                        <td>{result.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="dm-print-summary">
                <div>
                  <small>Class average</small>

                  <strong>
                    {format(classAverage)}
                    /20
                  </strong>
                </div>

                <div>
                  <small>Success rate</small>

                  <strong>
                    {successRate === null ? "—" : successRate.toFixed(1) + "%"}
                  </strong>
                </div>

                <div>
                  <small>Completed</small>

                  <strong>
                    {completedResults.length}/{currentClass.pupils.length}
                  </strong>
                </div>
              </div>

              <p className="dm-report-note">
                Subject average = [(CA + Test) ÷ 2 + (Exam × 2)] ÷ 3. Statistics
                are based on completed results only. Success threshold: 10/20.
              </p>
            </>
          )}

          {/* ANNUAL TABLE */}

          {reportType === "annual" && (
            <>
              <table>
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Pupil's full name</th>
                    <th>Term 1 /20</th>
                    <th>Term 2 /20</th>
                    <th>Term 3 /20</th>
                    <th>Annual /20</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {currentClass.pupils.map((p, i) => {
                    const result = annualResult(p);

                    return (
                      <tr key={p.id}>
                        <td>{i + 1}</td>

                        <td>{p.name}</td>

                        {result.averages.map((a, j) => (
                          <td key={j}>{format(a)}</td>
                        ))}

                        <td className={statusClass(result.average)}>
                          <strong>{format(result.average)}</strong>
                        </td>

                        <td>{result.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <p className="dm-report-note">
                Annual average = (Term 1 + Term 2 + Term 3) ÷ 3. All three term
                results must be available.
              </p>
            </>
          )}

          <p className="dm-report-note">
            Date: {new Date().toLocaleDateString("en-GB")}
          </p>

          <div className="dm-signatures">
            <strong>Teacher's signature</strong>

            <strong>Administration's signature</strong>
          </div>

          <p className="dm-report-footer">Generated by Assessment Pro</p>
        </section>
      )}
    </div>
  );
}

// ==========================================
// DATA CENTRE DESIGN
// ==========================================

const dataCSS = `

.dm-v3 {
  color:#203b61;
}

.dm-v3 .data-banner {
  padding:28px;
  border-radius:18px;
  color:white;
  background:
    linear-gradient(
      90deg,
      rgba(20,40,70,.96),
      rgba(30,65,110,.65)
    );
  margin-bottom:20px;
}

.dm-v3 .data-banner h1 {
  color:white;
  margin:8px 0;
}

.dm-v3 .data-banner p {
  color:#e5edff;
  line-height:1.6;
}

.dm-v3 .data-banner > small {
  font-size:10px;
  font-weight:800;
  letter-spacing:1px;
}

.dm-banner-label {
  display:inline-block;
  padding:7px 11px;
  background:#ffffff20;
  border:1px solid #ffffff40;
  border-radius:8px;
  font-size:11px;
  font-weight:bold;
  margin-top:8px;
}

.dm-v3 .data-stats {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:12px;
  margin-bottom:20px;
}

.dm-v3 .data-stat {
  background:white;
  border:1px solid #e1e8f0;
  border-radius:14px;
  padding:17px 8px;
  text-align:center;
  color:#52647c;
  font-size:12px;
}

.dm-v3 .data-stat > span {
  display:block;
  font-size:21px;
  margin-bottom:8px;
}

.dm-v3 .data-stat strong {
  display:block;
  color:#244c80;
  font-size:26px;
  margin-bottom:6px;
}

.dm-selection {
  margin-bottom:20px;
}

.dm-section-heading {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px;
  margin-bottom:14px;
}

.dm-section-heading small {
  font-size:9px;
  font-weight:800;
  letter-spacing:1px;
  color:#64748b;
}

.dm-section-heading h3 {
  margin:5px 0;
}

.dm-term {
  background:#e8eef8;
  color:#31568a;
  padding:7px 11px;
  border-radius:8px;
  font-size:12px;
  font-weight:bold;
}

.dm-selection select {
  width:100%;
}

.dm-v3 .data-grid {
  display:grid;
  grid-template-columns:
    repeat(2,minmax(0,1fr));
  gap:16px;
}

.dm-v3 .data-card {
  position:relative;
  background:white;
  border:1px solid #e0e7ef;
  border-radius:16px;
  padding:20px;
  box-shadow:0 4px 16px #18305208;
  min-width:0;
}

.dm-v3 .data-card h3 {
  color:#203b61;
  margin:12px 0;
  font-size:17px;
}

.dm-v3 .data-card p {
  color:#65748b;
  font-size:13px;
  line-height:1.7;
}

.dm-v3 .data-icon {
  width:48px;
  height:48px;
  display:grid;
  place-items:center;
  border-radius:12px;
  background:#eaf0ff;
  font-size:24px;
}

.dm-v3 .data-btn {
  display:block;
  width:100%;
  padding:12px;
  margin-top:10px;
  border:0;
  border-radius:10px;
  background:#31568a;
  color:white;
  cursor:pointer;
  font-size:12px;
  font-weight:600;
}

.dm-v3 .data-btn:disabled {
  opacity:.45;
  cursor:not-allowed;
}

.dm-v3 .data-btn.secondary {
  background:#edf2f9;
  color:#31568a;
}

.dm-v3 .data-btn.green {
  background:#287c58;
  color:white;
}

.dm-v3 .data-message {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  background:#eef4ff;
  border:1px solid #ccdafa;
  color:#234777;
  padding:14px;
  border-radius:10px;
  margin:15px 0;
  font-size:13px;
  line-height:1.6;
}

.dm-v3 .data-message button {
  background:transparent;
  border:0;
  color:inherit;
  font-size:20px;
}

.dm-v3 .dm-message-success {
  background:#eaf5ee;
  color:#287c58;
  border-color:#cde5d6;
}

.dm-v3 .dm-message-error {
  background:#fff0f0;
  color:#a33c45;
  border-color:#efcdd1;
}

.dm-v3 .data-preview {
  max-height:220px;
  overflow-y:auto;
  background:#f7f9fc;
  border-radius:10px;
  padding:12px;
  margin-top:12px;
}

.dm-v3 .data-preview div {
  padding:7px;
  border-bottom:1px solid #e2e8f0;
}

.dm-v3 .data-card input[type="file"] {
  width:100%;
  margin-top:12px;
  font-size:12px;
}

.dm-v3 .data-config {
  background:#f5f8fc;
  border:1px solid #e1e8f0;
  border-radius:12px;
  padding:14px;
  margin-top:15px;
}

.dm-v3 .data-config h4 {
  color:#203b61;
  margin:0 0 12px;
}

.dm-v3 .data-criteria-list {
  display:flex;
  flex-wrap:wrap;
  gap:7px;
}

.dm-v3 .data-criterion-chip {
  padding:7px 11px;
  border-radius:8px;
  background:#e7eefb;
  color:#31568a;
  font-size:12px;
}

.dm-class-summary {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:10px;
  margin:15px 0;
}

.dm-class-summary > div {
  background:#f0f6f8;
  padding:13px 5px;
  text-align:center;
  border-radius:10px;
}

.dm-class-summary small {
  display:block;
  color:#64748b;
  font-size:10px;
  margin-bottom:8px;
}

.dm-class-summary strong {
  color:#286a79;
  font-size:23px;
}

.dm-note {
  display:block;
  color:#64748b;
  font-size:11px;
  line-height:1.7;
  margin-top:12px;
}

.dm-info {
  background:#f2f6fc;
  color:#31568a;
  padding:10px;
  border-radius:8px;
  font-size:12px;
}

.dm-formula {
  background:#edf5f7;
  color:#286a79;
  border:1px solid #dce9ed;
  padding:12px;
  text-align:center;
  font-size:12px;
  font-weight:bold;
  border-radius:9px;
  line-height:1.6;
}

.dm-v3 .dm-academic-card {
  border-color:#cde1e8;
}

.dm-v3 .dm-backup-card {
  border-color:#cfe3d7;
}

.dm-academic-card .data-icon {
  background:#e0eff3;
}

.dm-backup-card .data-icon {
  background:#e3f2e9;
}

.dm-feature-label {
  display:inline-block;
  position:absolute;
  right:15px;
  top:20px;
  color:#287c58;
  background:#edf6f0;
  border-radius:6px;
  padding:6px 8px;
  font-size:9px;
  font-weight:800;
  letter-spacing:.5px;
}

.dm-backup-list {
  display:flex;
  flex-direction:column;
  gap:8px;
  padding:12px;
  border-radius:10px;
  background:#f5f9f6;
}

.dm-backup-list > div {
  display:flex;
  align-items:center;
  gap:8px;
  font-size:12px;
  color:#52647c;
}

.dm-backup-list span {
  color:#287c58;
  font-weight:bold;
}

.dm-versions {
  display:flex;
  gap:8px;
  margin:12px 0;
}

.dm-versions span {
  padding:6px 12px;
  border-radius:7px;
  background:#e8eef8;
  color:#31568a;
  font-size:12px;
  font-weight:bold;
}

.dm-alert {
  padding:12px;
  margin:12px 0;
  border-radius:9px;
  background:#fff7e8;
  border:1px solid #efdfbc;
  color:#946b2d;
  font-size:12px;
  line-height:1.7;
}

.dm-storage-row {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  border-bottom:1px solid #e7edf3;
  padding:12px 0;
  font-size:12px;
}

.dm-storage-row span {
  color:#64748b;
}

.dm-storage-row strong {
  color:#287c58;
  text-align:right;
}

.dm-report-settings {
  margin-top:20px;
  background:white;
  border:1px solid #dce5ef;
  border-radius:15px;
  padding:20px;
}

.dm-report-settings h3 {
  margin-top:0;
}

.dm-report-settings p {
  font-size:12px;
  color:#64748b;
}

.dm-fields {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:12px;
}

.dm-fields label {
  display:flex;
  flex-direction:column;
  gap:7px;
  font-size:12px;
  font-weight:600;
}

.dm-fields input {
  width:100%;
  min-width:0;
  border:1px solid #dce5ef;
  border-radius:9px;
  padding:11px;
  color:#203b61;
  background:white;
}

.dm-v3 .data-report {
  background:white;
  padding:22px;
  border:1px solid #dce5ef;
  border-radius:12px;
  margin-top:20px;
  overflow-x:auto;
  scroll-margin-top:20px;
}

.dm-report-toolbar {
  display:flex;
  justify-content:space-between;
  gap:10px;
  margin-bottom:20px;
}

.dm-report-toolbar button {
  padding:10px 13px;
  border-radius:8px;
  border:0;
  background:#edf2f9;
  color:#31568a;
  font-size:12px;
  font-weight:bold;
}

.dm-report-toolbar button:last-child {
  background:#31568a;
  color:white;
}

.dm-report-heading {
  text-align:center;
  color:#192b45;
}

.dm-report-heading p {
  font-size:13px;
  margin:5px 0;
}

.dm-report-heading h2 {
  margin:18px 0;
}

.dm-report-details {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
  font-size:12px;
  padding:15px 0;
  margin-bottom:12px;
  border-top:1px solid #dce5ef;
}

.dm-v3 .data-report table {
  width:100%;
  border-collapse:collapse;
  font-size:12px;
}

.dm-v3 .data-report th,
.dm-v3 .data-report td {
  border:1px solid #ccd4df;
  padding:8px;
  text-align:center;
  overflow-wrap:anywhere;
}

.dm-v3 .data-report th {
  background:#edf2f9;
  color:#192b45;
}

.dm-v3 .data-report td:nth-child(2) {
  text-align:left;
}

.dm-v3 .data-report tbody tr:nth-child(even) {
  background:#f8fafc;
}

.dm-pass {
  color:#287c58;
}

.dm-fail {
  color:#b74a50;
}

.dm-pending {
  color:#a67728;
}

.dm-print-summary {
  display:grid;
  grid-template-columns:
    repeat(3,minmax(0,1fr));
  gap:10px;
  margin:18px 0;
}

.dm-print-summary > div {
  padding:12px;
  border:1px solid #dce5ef;
  border-radius:8px;
  text-align:center;
}

.dm-print-summary small {
  display:block;
  color:#64748b;
  font-size:11px;
  margin-bottom:7px;
}

.dm-print-summary strong {
  font-size:18px;
}

.dm-report-note {
  font-size:11px;
  line-height:1.7;
  color:#64748b;
  margin-top:15px;
}

.dm-signatures {
  display:flex;
  justify-content:space-between;
  gap:20px;
  margin:35px 0;
  font-size:12px;
}

.dm-report-footer {
  text-align:center;
  color:#64748b;
  font-size:10px;
  margin-top:40px;
}

@media(max-width:650px) {

  .dm-v3 .data-grid {
    grid-template-columns:1fr;
  }

  .dm-v3 .data-stats {
    gap:7px;
  }

  .dm-v3 .data-stat {
    padding:12px 5px;
    font-size:10px;
  }

  .dm-v3 .data-stat strong {
    font-size:21px;
  }

  .dm-class-summary {
    gap:6px;
  }

  .dm-class-summary strong {
    font-size:19px;
  }

  .dm-fields {
    grid-template-columns:1fr;
  }

  .dm-report-details {
    grid-template-columns:1fr;
  }
}

@media print {

  body:has(#assessment-print) * {
    visibility:hidden!important;
  }

  body:has(#assessment-print)
  #assessment-print,

  body:has(#assessment-print)
  #assessment-print * {
    visibility:visible!important;
  }

  body:has(#assessment-print) {
    background:white!important;
  }

  #assessment-print {
    position:absolute;
    left:0;
    top:0;
    width:100%;
    padding:0!important;
    margin:0!important;
    border:0!important;
    color:black;
    background:white;
    overflow:visible!important;
    font-family:"Times New Roman",serif;
    font-size:12pt;
  }

  #assessment-print .no-print {
    display:none!important;
  }

  #assessment-print table {
    font-size:10pt;
    width:100%;
  }

  #assessment-print th,
  #assessment-print td {
    padding:5px;
    border:1px solid #777;
  }

  #assessment-print thead {
    display:table-header-group;
  }

  #assessment-print tr {
    break-inside:avoid;
  }

  #assessment-print .dm-report-details {
    grid-template-columns:1fr 1fr;
  }

  #assessment-print .dm-print-summary,
  #assessment-print .dm-signatures {
    break-inside:avoid;
  }

  @page {
    size:A4 landscape;
    margin:10mm;
  }
}

`;
