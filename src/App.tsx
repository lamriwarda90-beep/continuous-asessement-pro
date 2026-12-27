import { writeLocalItem } from "./localData";
import React, { useState, useEffect } from "react";

import QuickAssessment from "./QuickAssessment";
import DataManager from "./DataManager";
import ClassManager from "./ClassManager";
import SeatingPlan from "./ClassroomSeating";
import SmartRotation from "./SmartRotation";
import QuizArena from "./QuizArena";
import Analytics from "./AssessmentAnalytics";
import AcademicResults from "./AcademicResults";
import CompetencyDiagnostic from "./CompetencyDiagnostic";
import AssessmentMarks from "./AssessmentMarks";
import AssessmentHistory from "./AssessmentHistory";

import AssessmentSettings, {
  loadSettings,
  defaultSettings,
  DEFAULT_CRITERIA,
  validCriteria,
} from "./AssessmentSettings";

import type { Criterion, TermSettings } from "./AssessmentSettings";

import "./styles.css";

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

const TERMS = ["Term 1", "Term 2", "Term 3"];

// ==========================================
// PROFESSIONAL LINE ICONS
// ==========================================

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const icons: Record<string, React.ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9M9 21v-8h6v8" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
        <path d="M16 5a3 3 0 0 1 0 6M17 15a5 5 0 0 1 4 5v1" />
      </>
    ),

    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 14 3 3 5-6" />
      </>
    ),

    person: (
      <>
        <circle cx="10" cy="7" r="4" />
        <path d="M3 21v-3a7 7 0 0 1 14 0" />
        <path d="m16 14 2 2 4-5" />
      </>
    ),

    seating: (
      <>
        <rect x="3" y="3" width="18" height="5" rx="1" />
        <rect x="3" y="12" width="7" height="8" rx="2" />
        <rect x="14" y="12" width="7" height="8" rx="2" />
        <path d="M6.5 15h.01M17.5 15h.01" />
      </>
    ),

    rotation: (
      <>
        <path d="M3 6h3c4 0 5 12 9 12h6" />
        <path d="m17 14 4 4-4 4" />
        <path d="M3 18h3c1.5 0 2.5-2 3.5-4" />
        <path d="M14 8c1-2 2-2 3-2h4" />
        <path d="m17 2 4 4-4 4" />
      </>
    ),

    trophy: (
      <>
        <path d="M7 3h10v7a5 5 0 0 1-10 0Z" />
        <path d="M7 5H3v2a4 4 0 0 0 4 4" />
        <path d="M17 5h4v2a4 4 0 0 1-4 4" />
        <path d="M12 15v5M8 21h8" />
      </>
    ),

    marks: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 9v12M15 9v12M3 15h18" />
      </>
    ),

    graduate: (
      <>
        <path d="m2 9 10-5 10 5-10 5Z" />
        <path d="M6 11v6c3 3 9 3 12 0v-6M22 9v6" />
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

    diagnostic: (
      <>
        <path d="M13 3H5v18h9M13 3l5 5h-5ZM8 10h4M8 14h2" />
        <circle cx="17" cy="16" r="4" />
        <path d="m20 19 2 3" />
      </>
    ),

    history: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l4 2M3 3v5h5" />
      </>
    ),

    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 4 16 4 16 0V5" />
        <path d="M4 12c0 4 16 4 16 0M4 17c0 4 16 4 16 0" />
      </>
    ),

    settings: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path
          d="M9 3h6l.7 3 2.8 1 2.5-.5 1 4-2 2 .5 3 1 2-3 3-3-.8-2.5 1-1 2H9l-1-3-3-1-2 .5-2-4 2-2V10L1 8l2-4 3 .7 2-1Z"
          transform="translate(1 0) scale(.93)"
        />
      </>
    ),

    book: (
      <>
        <path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2" />
        <path d="M12 6c3-3 7-3 10-2v15c-4-1-7-1-10 2" />
        <path d="M12 6v15M15 12l2 2 3-4" />
      </>
    ),

    menu: <path d="M4 6h16M4 12h16M4 18h16" />,

    close: <path d="m6 6 12 12M18 6 6 18" />,

    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,

    chevron: <path d="m9 18 6-6-6-6" />,

    previous: <path d="m15 18-6-6 6-6" />,

    down: <path d="m6 9 6 6 6-6" />,

    check: <path d="m5 12 4 4L19 6" />,

    undo: (
      <>
        <path d="M9 4 3 10l6 6" />
        <path d="M3 10h11a6 6 0 0 1 0 12" />
      </>
    ),

    shield: (
      <>
        <path d="m12 2 9 4v6c0 5-5 9-9 11-4-2-9-6-9-11V6Z" />
        <path d="m8 12 3 3 5-6" />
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

    notebook: (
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

    pencil: <path d="m4 16 12-12 4 4L8 20H4v-4ZM13 7l4 4M4 16l4 4" />,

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
      stroke="currentColor"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ap-icon"
    >
      {icons[name] || icons.book}
    </svg>
  );
}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const MENU = [
  {
    title: "Workspace",
    items: [
      {
        page: "Home",
        label: "Home",
        icon: "home",
        color: "blue",
      },
      {
        page: "Classes",
        label: "My Classes",
        icon: "users",
        color: "blue",
      },
    ],
  },
  {
    title: "Classroom Tools",
    items: [
      {
        page: "Seating",
        label: "Seating Plan",
        icon: "seating",
        color: "orange",
      },
      {
        page: "Rotation",
        label: "Smart Rotation",
        icon: "rotation",
        color: "teal",
      },
      {
        page: "Quiz",
        label: "Quiz Arena",
        icon: "trophy",
        color: "gold",
      },
    ],
  },
  {
    title: "Assessment",
    items: [
      {
        page: "Quick",
        label: "Quick Assessment",
        icon: "clipboard",
        color: "green",
      },
      {
        page: "Assess",
        label: "Individual Assessment",
        icon: "person",
        color: "purple",
      },
      {
        page: "Marks",
        label: "Assessment Marks",
        icon: "marks",
        color: "sky",
      },
      {
        page: "History",
        label: "Assessment History",
        icon: "history",
        color: "slate",
      },
    ],
  },
  {
    title: "Results & Analysis",
    items: [
      {
        page: "Results",
        label: "Academic Results",
        icon: "graduate",
        color: "teal",
      },
      {
        page: "Analytics",
        label: "Analytics",
        icon: "chart",
        color: "indigo",
      },
      {
        page: "Diagnostic",
        label: "Competency Diagnostic",
        icon: "diagnostic",
        color: "coral",
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        page: "Data",
        label: "Data Centre",
        icon: "database",
        color: "green",
      },
      {
        page: "Settings",
        label: "Settings",
        icon: "settings",
        color: "slate",
      },
    ],
  },
];

// ==========================================
// ORIGINAL HOMEPAGE PICTURES
// ==========================================

const CARDS = [
  {
    page: "Classes",
    title: "My Classes",
    description: "Manage classes and pupils",
    image: "QGysh2d",
    icon: "users",
    color: "blue",
  },
  {
    page: "Quick",
    title: "Quick Assessment",
    description: "Record classroom observations",
    image: "Mw4SsQh",
    icon: "clipboard",
    color: "green",
  },
  {
    page: "Assess",
    title: "Individual Assessment",
    description: "Monitor individual performance",
    image: "v4ASggm",
    icon: "person",
    color: "purple",
  },
  {
    page: "Marks",
    title: "Assessment Marks",
    description: "View calculated marks",
    image: "wFtta4v",
    icon: "marks",
    color: "sky",
  },
  {
    page: "History",
    title: "Assessment History",
    description: "Review recorded evidence",
    image: "BIrtsnd",
    icon: "history",
    color: "orange",
  },
  {
    page: "Data",
    title: "Data Centre",
    description: "Import, export and protect records",
    image: "oA3sv3U",
    icon: "database",
    color: "teal",
  },
];

// ==========================================
// LOAD SAVED DATA
// ==========================================

function loadClasses(): SchoolClass[] {
  const raw = localStorage.getItem("assessment-pro-v1");
  try {
    const data = JSON.parse(raw || "[]");

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function initialiseSettings(): TermSettings {
  const defaults = defaultSettings();

  try {
    const saved = loadSettings();

    TERMS.forEach((term) => {
      if (saved && validCriteria(saved[term])) {
        defaults[term] = saved[term];
      }
    });

    return defaults;
  } catch {
    return defaults;
  }
}

function loadAcademicRegister(): AcademicRegister {
  const raw = localStorage.getItem("assessment-pro-academic-v1");
  try {
    if (!raw) return {};

    const data = JSON.parse(raw);

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return {};
    }

    return data;
  } catch {
    return {};
  }
}

function validAcademicMark(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= 20
  );
}

// ==========================================
// INDIVIDUAL ASSESSMENT VISUALS
// ==========================================

function pupilInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function criterionVisual(criterion: Criterion, index: number) {
  const name = criterion.name.toLowerCase();

  if (name.includes("participation")) {
    return { icon: "hand", color: "blue" };
  }

  if (
    name.includes("speaking") ||
    name.includes("english") ||
    name.includes("communication")
  ) {
    return { icon: "speech", color: "teal" };
  }

  if (name.includes("copybook") || name.includes("notebook")) {
    return { icon: "notebook", color: "purple" };
  }

  if (name.includes("project") || name.includes("portfolio")) {
    return { icon: "project", color: "orange" };
  }

  if (name.includes("behaviour") || name.includes("behavior")) {
    return { icon: "shield", color: "green" };
  }

  if (name.includes("homework")) {
    return { icon: "home", color: "gold" };
  }

  if (name.includes("classwork")) {
    return { icon: "pencil", color: "sky" };
  }

  const colors = ["blue", "teal", "purple", "orange", "green", "gold", "sky"];

  return {
    icon: "clipboard",
    color: colors[index % colors.length],
  };
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  const [classes, setClasses] = useState<SchoolClass[]>(loadClasses);

  const [settings, setSettings] = useState<TermSettings>(initialiseSettings);

  const [page, setPage] = useState("Home");

  const [classId, setClassId] = useState("");

  const [pupilId, setPupilId] = useState("");

  const [term, setTerm] = useState("Term 1");

  const [menuOpen, setMenuOpen] = useState(false);

  const [storageError, setStorageError] = useState(false);

  const [settingsError, setSettingsError] = useState(false);

  const [academicRegister, setAcademicRegister] =
    useState<AcademicRegister>(loadAcademicRegister);

  const termCriteria = settings?.[term] || DEFAULT_CRITERIA;

  const criteria = termCriteria.filter((c) => !c.archived);

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

  const currentClass = classes.find((c) => c.id === classId) || classes[0];

  const pupil =
    currentClass?.pupils.find((p) => p.id === pupilId) ||
    currentClass?.pupils[0];

  // ========================================
  // LOCAL STORAGE
  // ========================================

  useEffect(() => {
    let active = true;
    writeLocalItem("assessment-pro-v1", JSON.stringify(classes))
      .then(() => {
        if (active) setStorageError(false);
      })
      .catch(() => {
        if (active) setStorageError(true);
      });
    return () => {
      active = false;
    };
  }, [classes]);

  useEffect(() => {
    let active = true;
    writeLocalItem("assessment-pro-settings-v1", JSON.stringify(settings))
      .then(() => {
        if (active) setSettingsError(false);
      })
      .catch(() => {
        if (active) setSettingsError(true);
      });
    return () => {
      active = false;
    };
  }, [settings]);

  useEffect(() => {
    setAcademicRegister(loadAcademicRegister());
  }, [page, term]);

  useEffect(() => {
    function refreshAcademicData() {
      setAcademicRegister(loadAcademicRegister());
    }

    window.addEventListener("storage", refreshAcademicData);

    window.addEventListener("focus", refreshAcademicData);

    return () => {
      window.removeEventListener("storage", refreshAcademicData);

      window.removeEventListener("focus", refreshAcademicData);
    };
  }, []);

  // ========================================
  // MOBILE MENU
  // ========================================

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);

        document.getElementById("ap-menu-toggle")?.focus();
      }
    }

    window.addEventListener("keydown", handleEscape);

    document.getElementById("ap-close-menu")?.focus();

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  function navigate(target: string) {
    setPage(target);
    setMenuOpen(false);
    setAcademicRegister(loadAcademicRegister());

    window.scrollTo(0, 0);
  }

  // ========================================
  // ASSESSMENT SETTINGS
  // ========================================

  function saveCriteria(updated: Criterion[]) {
    const complete = [
      ...updated,

      ...termCriteria
        .filter((c) => !updated.some((u) => u.id === c.id))
        .map((c) => ({
          ...c,
          archived: true,
        })),
    ];

    if (!validCriteria(updated) || !validCriteria(complete)) {
      window.alert("Active criteria must total 20 marks.");

      return;
    }

    setSettings((old) => ({
      ...old,
      [term]: complete,
    }));
  }

  // ========================================
  // RECORD OBSERVATIONS
  // ========================================

  function recordQuick(ids: string[], criterion: string, positive: boolean) {
    if (
      !currentClass ||
      !ids.length ||
      !criteria.some((c) => c.id === criterion)
    ) {
      return;
    }

    const observation: Observation = {
      criterion,
      positive,
      date: new Date().toISOString(),
      term,
    };

    setClasses((old) =>
      old.map((c) =>
        c.id === currentClass.id
          ? {
              ...c,
              pupils: c.pupils.map((p) =>
                ids.includes(p.id)
                  ? {
                      ...p,
                      records: [...p.records, { ...observation }],
                    }
                  : p
              ),
            }
          : c
      )
    );
  }

  // ========================================
  // UNDO OBSERVATION
  // ========================================

  function undoQuick(id: string, criterion: string) {
    if (!currentClass) return;

    setClasses((old) =>
      old.map((c) =>
        c.id === currentClass.id
          ? {
              ...c,

              pupils: c.pupils.map((p) => {
                if (p.id !== id) return p;

                const records = [...p.records];

                for (let i = records.length - 1; i >= 0; i--) {
                  if (
                    records[i].criterion === criterion &&
                    records[i].term === term
                  ) {
                    records.splice(i, 1);
                    break;
                  }
                }

                return {
                  ...p,
                  records,
                };
              }),
            }
          : c
      )
    );
  }

  // ========================================
  // MARK CALCULATIONS
  // ========================================

  function recordsFor(p: Pupil, id: string) {
    return p.records.filter((r) => r.criterion === id && r.term === term);
  }

  function criterionMark(p: Pupil, c: Criterion) {
    const records = recordsFor(p, c.id);

    if (!records.length) {
      return "—";
    }

    return (
      (records.filter((r) => r.positive).length / records.length) *
      c.weight
    ).toFixed(2);
  }

  function calculate(p: Pupil) {
    let total = 0;

    let covered = 0;

    let assessedCount = 0;

    criteria.forEach((c) => {
      const records = recordsFor(p, c.id);

      if (records.length) {
        covered += c.weight;

        assessedCount++;

        total +=
          (records.filter((r) => r.positive).length / records.length) *
          c.weight;
      }
    });

    const complete =
      criteria.length > 0 &&
      assessedCount === criteria.length &&
      Math.abs(totalWeight - 20) < 0.000001;

    const provisional = covered ? ((total / covered) * 20).toFixed(2) : "—";

    const final = complete ? total.toFixed(2) : "—";

    return {
      complete,
      provisional,
      final,
      rawFinal: complete ? total : null,
      mark: complete ? final : provisional,
      assessedCount,

      coverage: totalWeight
        ? complete
          ? 100
          : Math.min(99.99, Number(((covered / totalWeight) * 100).toFixed(2)))
        : 0,
    };
  }

  // ========================================
  // ACADEMIC AVERAGE
  // ========================================

  function calculateAcademicAverage(p: Pupil): number | null {
    const ca = calculate(p).rawFinal;

    const key = JSON.stringify([p.id, term]);

    const marks = academicRegister[key];

    if (
      ca === null ||
      !marks ||
      !validAcademicMark(marks.test) ||
      !validAcademicMark(marks.exam)
    ) {
      return null;
    }

    const test = Number(marks.test);

    const exam = Number(marks.exam);

    return ((ca + test) / 2 + exam * 2) / 3;
  }

  // ========================================
  // INDIVIDUAL PUPIL STATISTICS
  // ========================================

  const pupilResult = pupil ? calculate(pupil) : null;

  const pupilAcademicAverage = pupil ? calculateAcademicAverage(pupil) : null;

  const pupilIndex =
    currentClass && pupil
      ? currentClass.pupils.findIndex((p) => p.id === pupil.id)
      : -1;

  const pupilObservationCount = pupil
    ? pupil.records.filter(
        (r) => r.term === term && criteria.some((c) => c.id === r.criterion)
      ).length
    : 0;

  // ========================================
  // SHARED CLASS SELECTOR
  // ========================================

  const selector = (
    <div className="ap-class-selector">
      <div className="ap-selector-icon">
        <Icon name="users" size={20} />
      </div>

      <div className="ap-selector-content">
        <label htmlFor="ap-current-class">Select class</label>

        <select
          id="ap-current-class"
          value={currentClass?.id || ""}
          onChange={(e) => {
            setClassId(e.target.value);
            setPupilId("");
          }}
        >
          {!classes.length && <option value="">No classes yet</option>}

          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <span className="ap-class-size">
        {currentClass?.pupils.length || 0} pupils
      </span>
    </div>
  );

  const config = (
    <div className="ap-configuration">
      <Icon name="clipboard" size={19} />

      <span>
        {term} · {criteria.length} active criteria ·{" "}
        {Number(totalWeight.toFixed(4))}/20
      </span>
    </div>
  );

  const empty = (
    <section className="panel ap-empty">
      <div className="ap-empty-icon icon-blue">
        <Icon name="users" size={36} />
      </div>

      <h2>No pupils available</h2>

      <p>Add a class and pupils to begin.</p>

      <button className="primary" onClick={() => navigate("Classes")}>
        Manage classes
      </button>
    </section>
  );

  function pageHeading(title: string, icon: string, color: string) {
    return (
      <div className="ap-page-heading">
        <div className={`ap-page-icon icon-${color}`}>
          <Icon name={icon} size={27} />
        </div>

        <h1>{title}</h1>
      </div>
    );
  }

  // ========================================
  // APPLICATION INTERFACE
  // ========================================

  return (
    <div className={`app ${menuOpen ? "nav-open" : ""}`}>
      <style>{appCSS}</style>

      <style>{individualCSS}</style>

      {/* HEADER */}

      <header className="ap-header">
        <div className="ap-brand-area">
          <button
            id="ap-menu-toggle"
            className="ap-menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="ap-sidebar"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name="menu" size={24} />
          </button>

          <div className="brand">
            <div className="logo">
              <Icon name="book" size={28} />
            </div>

            <div>
              <h2>Assessment Pro</h2>

              <small>Teacher's Digital Copybook</small>
            </div>
          </div>
        </div>

        <div className="ap-term-control">
          <label htmlFor="ap-term">Academic term</label>

          <select
            id="ap-term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* MOBILE SIDEBAR BACKDROP */}

      {menuOpen && (
        <div
          className="ap-nav-backdrop"
          aria-hidden="true"
          onClick={() => {
            setMenuOpen(false);

            document.getElementById("ap-menu-toggle")?.focus();
          }}
        />
      )}

      {/* SIDEBAR */}

      <nav id="ap-sidebar" className="ap-sidebar" aria-label="Main navigation">
        <div className="ap-sidebar-mobile-header">
          <div className="ap-sidebar-brand">
            <div className="ap-sidebar-logo">
              <Icon name="book" size={23} />
            </div>

            <strong>Assessment Pro</strong>
          </div>

          <button
            id="ap-close-menu"
            className="ap-close-menu"
            aria-label="Close navigation menu"
            onClick={() => {
              setMenuOpen(false);

              document.getElementById("ap-menu-toggle")?.focus();
            }}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {MENU.map((group) => (
          <div key={group.title} className="ap-nav-group">
            <div className="ap-nav-heading">{group.title}</div>

            {group.items.map((item) => (
              <button
                key={item.page}
                type="button"
                className={
                  "ap-nav-item " + (page === item.page ? "active" : "")
                }
                aria-current={page === item.page ? "page" : undefined}
                onClick={() => navigate(item.page)}
              >
                <span className={`ap-nav-icon icon-${item.color}`}>
                  <Icon name={item.icon} size={18} />
                </span>

                <span className="ap-nav-label">{item.label}</span>

                {page === item.page && (
                  <span className="ap-nav-current">
                    <Icon name="chevron" size={15} />
                  </span>
                )}
              </button>
            ))}
          </div>
        ))}

        <div className="ap-sidebar-bottom">
          <Icon name="shield" size={18} />

          <span>Local data storage</span>
        </div>
      </nav>

      {/* MAIN CONTENT */}

      <main id="ap-main">
        {storageError && (
          <p className="warning">
            Storage failed. Latest records may not be saved.
          </p>
        )}

        {settingsError && (
          <p className="warning">Unable to save settings. Download a backup.</p>
        )}

        {/* HOMEPAGE */}

        {page === "Home" && (
          <>
            <section className="hero ap-home-hero">
              <div className="ap-hero-content">
                <h1>Welcome to Assessment Pro</h1>

                <p>Your personal classroom assessment workspace.</p>
              </div>
            </section>

            <div className="ap-section-heading">
              <h2>Your workspace</h2>
            </div>

            <div className="tiles ap-home-tiles">
              {CARDS.map((c) => (
                <button
                  key={c.page}
                  type="button"
                  className="tile photo-tile"
                  data-page={c.page}
                  onClick={() => navigate(c.page)}
                >
                  <div className={`ap-tile-visual icon-${c.color}`}>
                    <div className="ap-image-fallback">
                      <Icon name={c.icon} size={56} />
                    </div>

                    <img
                      className="tile-photo"
                      src={"./images/" + c.image + ".jpeg"}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>

                  <div className="tile-content">
                    <span className={`tile-icon icon-${c.color}`}>
                      <Icon name={c.icon} size={22} />
                    </span>

                    <div className="tile-text">
                      <h3>{c.title}</h3>

                      <p>{c.description}</p>
                    </div>

                    <span className="tile-arrow">
                      <Icon name="chevron" size={18} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* CLASS MANAGEMENT */}

        {page === "Classes" && (
          <ClassManager classes={classes} setClasses={setClasses} />
        )}

        {/* SETTINGS */}

        {page === "Settings" && (
          <AssessmentSettings
            key={term}
            criteria={termCriteria}
            term={term}
            onSave={saveCriteria}
          />
        )}

        {/* QUICK ASSESSMENT */}

        {page === "Quick" && (
          <>
            {selector}

            {config}

            {currentClass && currentClass.pupils.length ? (
              <QuickAssessment
                key={currentClass.id + "-" + term}
                pupils={currentClass.pupils}
                term={term}
                criteria={termCriteria}
                onRecord={recordQuick}
                onUndo={undoQuick}
              />
            ) : (
              empty
            )}
          </>
        )}

        {/* CLASSROOM SEATING */}

        {page === "Seating" && (
          <>
            {selector}

            {currentClass ? (
              <SeatingPlan
                key={currentClass.id}
                classId={currentClass.id}
                className={currentClass.name}
                pupils={currentClass.pupils}
                term={term}
                criteria={termCriteria}
                onRecord={recordQuick}
                onUndo={undoQuick}
              />
            ) : (
              empty
            )}
          </>
        )}

        {/* SMART ROTATION */}

        {page === "Rotation" && (
          <>
            {selector}

            {currentClass && currentClass.pupils.length ? (
              <SmartRotation
                key={currentClass.id + "-" + term}
                className={currentClass.name}
                pupils={currentClass.pupils}
                term={term}
                criteria={termCriteria}
                onRecord={recordQuick}
                onUndo={undoQuick}
              />
            ) : (
              empty
            )}
          </>
        )}

        {/* QUIZ ARENA */}

        {page === "Quiz" && (
          <>
            {selector}

            {currentClass && currentClass.pupils.length ? (
              <QuizArena
                key={currentClass.id + "-" + term}
                className={currentClass.name}
                pupils={currentClass.pupils}
              />
            ) : (
              empty
            )}
          </>
        )}

        {/* ACADEMIC RESULTS */}

        {page === "Results" && (
          <AcademicResults classes={classes} term={term} settings={settings} />
        )}

        {/* COMPETENCY DIAGNOSTIC */}

        {page === "Diagnostic" && (
          <div className="diagnostic-page">
            <CompetencyDiagnostic classes={classes} term={term} />
          </div>
        )}

        {/* ANALYTICS */}

        {page === "Analytics" && (
          <Analytics classes={classes} term={term} settings={settings} />
        )}

        {/* INDIVIDUAL ASSESSMENT */}

        {page === "Assess" && (
          <div className="iap-container">
            {pageHeading("Individual Assessment", "person", "purple")}

            {selector}

            {pupil && currentClass && pupilResult ? (
              <>
                {/* PUPIL PROFILE */}

                <section className="iap-profile">
                  <div className="iap-profile-main">
                    <div className="iap-avatar">
                      {pupilInitials(pupil.name)}
                    </div>

                    <div className="iap-profile-info">
                      <h2>{pupil.name}</h2>

                      <div className="iap-profile-meta">
                        <Icon name="users" size={15} />

                        <span>{currentClass.name}</span>

                        <span className="iap-meta-dot" />

                        <span>{term}</span>
                      </div>

                      <div className="iap-record-label">
                        <Icon name="clipboard" size={15} />
                        {pupilObservationCount} active-criterion observations
                        this term
                      </div>
                    </div>
                  </div>

                  <div className="iap-pupil-navigation">
                    <div className="iap-navigation-label">
                      Pupil {pupilIndex + 1} of {currentClass.pupils.length}
                    </div>

                    <div className="iap-navigation-controls">
                      <button
                        type="button"
                        aria-label="Previous pupil"
                        disabled={pupilIndex <= 0}
                        onClick={() => {
                          if (pupilIndex > 0) {
                            setPupilId(currentClass.pupils[pupilIndex - 1].id);
                          }
                        }}
                      >
                        <Icon name="previous" size={21} />
                      </button>

                      <select
                        aria-label="Select pupil"
                        value={pupil.id}
                        onChange={(e) => setPupilId(e.target.value)}
                      >
                        {currentClass.pupils.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        aria-label="Next pupil"
                        disabled={pupilIndex >= currentClass.pupils.length - 1}
                        onClick={() => {
                          if (pupilIndex < currentClass.pupils.length - 1) {
                            setPupilId(currentClass.pupils[pupilIndex + 1].id);
                          }
                        }}
                      >
                        <Icon name="chevron" size={21} />
                      </button>
                    </div>
                  </div>
                </section>

                {/* PERFORMANCE SUMMARY */}

                <div className="iap-performance-grid">
                  <section className="iap-summary iap-summary-mark">
                    <div className="iap-summary-top">
                      <div className="iap-summary-icon icon-blue">
                        <Icon name="clipboard" size={22} />
                      </div>

                      <small>
                        {pupilResult.complete
                          ? "Final continuous assessment"
                          : "Provisional assessment"}
                      </small>
                    </div>

                    <div className="iap-mark-value">
                      <strong>{pupilResult.mark}</strong>

                      <span>/20</span>
                    </div>

                    <div
                      className={
                        "iap-mark-status " +
                        (pupilResult.complete
                          ? "iap-complete"
                          : "iap-incomplete")
                      }
                    >
                      <Icon
                        name={pupilResult.complete ? "check" : "history"}
                        size={14}
                      />

                      {pupilResult.complete
                        ? "Final mark calculated"
                        : pupilResult.assessedCount
                        ? "Assessment in progress"
                        : "Not assessed yet"}
                    </div>
                  </section>

                  {/* COVERAGE */}

                  <section className="iap-summary iap-summary-coverage">
                    <div className="iap-summary-top">
                      <div className="iap-summary-icon icon-green">
                        <Icon name="target" size={22} />
                      </div>

                      <small>Assessment coverage</small>
                    </div>

                    <div className="iap-coverage-content">
                      <div
                        className="iap-coverage-ring"
                        role="img"
                        aria-label={`Assessment coverage ${pupilResult.coverage}%`}
                        style={{
                          background: `conic-gradient(
                            #38a37c ${pupilResult.coverage * 3.6}deg,
                            #e1eee8 0deg
                          )`,
                        }}
                      >
                        <div className="iap-coverage-inner">
                          <strong>
                            {pupilResult.coverage}
                            <span>%</span>
                          </strong>
                        </div>
                      </div>

                      <div className="iap-coverage-text">
                        <strong>
                          {pupilResult.assessedCount}/{criteria.length}
                        </strong>

                        <small>Criteria assessed</small>
                      </div>
                    </div>
                  </section>

                  {/* ACADEMIC AVERAGE */}

                  <section className="iap-summary iap-summary-academic">
                    <div className="iap-summary-top">
                      <div className="iap-summary-icon icon-purple">
                        <Icon name="graduate" size={22} />
                      </div>

                      <small>English subject average</small>
                    </div>

                    <div className="iap-mark-value">
                      <strong>
                        {pupilAcademicAverage === null
                          ? "—"
                          : pupilAcademicAverage.toFixed(2)}
                      </strong>

                      <span>/20</span>
                    </div>

                    <p className="iap-academic-note">
                      {pupilAcademicAverage === null
                        ? "Requires final assessment, test and exam marks"
                        : "Continuous assessment, test and exam"}
                    </p>
                  </section>
                </div>

                {/* CRITERIA */}

                <div className="iap-assessment-heading">
                  <div>
                    <h2>Assessment criteria</h2>

                    <p>
                      {criteria.length} active criteria ·{" "}
                      {Number(totalWeight.toFixed(4))}/20
                    </p>
                  </div>
                </div>

                {!criteria.length && (
                  <div className="iap-empty">
                    No active assessment criteria for this term.
                  </div>
                )}

                <div className="iap-criteria-grid">
                  {criteria.map((c, index) => {
                    const records = recordsFor(pupil, c.id);

                    const positive = records.filter((r) => r.positive).length;

                    const negative = records.length - positive;

                    const percentage = records.length
                      ? (positive / records.length) * 100
                      : 0;

                    const visual = criterionVisual(c, index);

                    return (
                      <section
                        className={`iap-criterion-card iap-color-${visual.color}`}
                        key={`${pupil.id}-${term}-${c.id}`}
                      >
                        <div className="iap-criterion-header">
                          <div
                            className={`iap-criterion-icon icon-${visual.color}`}
                          >
                            <Icon name={visual.icon} size={25} />
                          </div>

                          <div className="iap-criterion-name">
                            <h3>{c.name}</h3>

                            <small>Maximum {c.weight} points</small>
                          </div>

                          <div className="iap-criterion-mark">
                            <strong>{criterionMark(pupil, c)}</strong>

                            <span>/{c.weight}</span>
                          </div>
                        </div>

                        <div className="iap-criterion-progress">
                          <div
                            className="iap-criterion-track"
                            role="progressbar"
                            aria-label={`${c.name} positive observations`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={
                              records.length
                                ? Math.round(percentage)
                                : undefined
                            }
                            aria-valuetext={
                              records.length
                                ? `${Math.round(percentage)}%`
                                : "Not assessed"
                            }
                          >
                            <div
                              style={{
                                width: `${percentage}%`,
                              }}
                            />
                          </div>

                          <span>
                            {records.length
                              ? `${Math.round(percentage)}%`
                              : "Not assessed"}
                          </span>
                        </div>

                        <div className="iap-counts">
                          <span className="iap-count-positive">
                            <Icon name="check" size={15} />
                            {positive} positive
                          </span>

                          <span className="iap-count-negative">
                            <Icon name="close" size={15} />
                            {negative} negative
                          </span>
                        </div>

                        <div className="iap-actions">
                          <button
                            type="button"
                            className="iap-positive"
                            aria-label={`Record positive ${c.name} for ${pupil.name}`}
                            onClick={() => recordQuick([pupil.id], c.id, true)}
                          >
                            <Icon name="check" size={22} />
                            Positive
                          </button>

                          <button
                            type="button"
                            className="iap-negative"
                            aria-label={`Record negative ${c.name} for ${pupil.name}`}
                            onClick={() => recordQuick([pupil.id], c.id, false)}
                          >
                            <Icon name="close" size={22} />
                            Negative
                          </button>

                          <button
                            type="button"
                            className="iap-undo"
                            title="Undo latest observation"
                            aria-label={`Undo latest ${c.name} observation for ${pupil.name}`}
                            disabled={!records.length}
                            onClick={() => undoQuick(pupil.id, c.id)}
                          >
                            <Icon name="undo" size={21} />
                          </button>
                        </div>

                        {/* OBSERVATION EVIDENCE */}

                        {records.length > 0 && (
                          <details className="iap-evidence">
                            <summary>
                              <Icon name="history" size={17} />

                              <span>
                                {records.length}{" "}
                                {records.length === 1
                                  ? "observation"
                                  : "observations"}
                              </span>

                              <Icon name="down" size={16} />
                            </summary>

                            <div className="iap-evidence-items">
                              {records.map((r, i) => (
                                <span
                                  key={i}
                                  className={
                                    r.positive
                                      ? "iap-evidence-positive"
                                      : "iap-evidence-negative"
                                  }
                                  role="img"
                                  title={
                                    (r.positive ? "Positive" : "Negative") +
                                    " · " +
                                    new Date(r.date).toLocaleString()
                                  }
                                  aria-label={
                                    (r.positive ? "Positive" : "Negative") +
                                    " · " +
                                    new Date(r.date).toLocaleString()
                                  }
                                >
                                  <Icon
                                    name={r.positive ? "check" : "close"}
                                    size={16}
                                  />
                                </span>
                              ))}
                            </div>
                          </details>
                        )}
                      </section>
                    );
                  })}
                </div>

                <div className="iap-note">
                  <Icon name="shield" size={19} />

                  <p>
                    Provisional marks use assessed criteria only. Final marks
                    require observations for all active criteria totalling 20
                    marks. Archived criteria are excluded from calculations.
                  </p>
                </div>
              </>
            ) : (
              empty
            )}
          </div>
        )}

        {/* ======================================
            ASSESSMENT MARKS
        ======================================= */}

        {page === "Marks" && (
          <>
            {pageHeading("Assessment Marks", "marks", "sky")}

            {selector}

            <AssessmentMarks
              key={`${currentClass?.id || "empty"}-${term}`}
              schoolClass={currentClass}
              term={term}
              criteria={criteria}
              calculate={calculate}
              criterionMark={criterionMark}
            />
          </>
        )}

        {/* ======================================
            NEW ASSESSMENT HISTORY
        ======================================= */}

        {page === "History" && (
          <>
            {pageHeading("Assessment History", "history", "orange")}

            {selector}

            <AssessmentHistory
              key={`${currentClass?.id || "empty"}-${term}`}
              pupils={currentClass?.pupils || []}
              term={term}
              criteria={termCriteria}
            />
          </>
        )}

        {/* DATA CENTRE */}

        {page === "Data" && (
          <>
            <DataManager
              classes={classes}
              setClasses={setClasses}
              term={term}
              settings={settings}
              setSettings={setSettings}
            />

            <div className="ap-data-notice">
              <Icon name="shield" size={20} />

              <p>
                Diagnostic records and seating arrangements are stored
                separately and are not yet included in the standard backup.
              </p>
            </div>
          </>
        )}
      </main>

      <footer className="ap-designer-footer">
        <div className="ap-designer-ornament" aria-hidden="true">
          <span />◆<span />
        </div>
        <div className="ap-designer-label">Designed by</div>
        <div className="ap-designer-name">Lamri Warda</div>
        <div className="ap-designer-app">Assessment Pro</div>
      </footer>
    </div>
  );
}

// ==========================================
// APPLICATION DESIGN
// ==========================================

const appCSS = `

.app > header.ap-header {
  background:#fff;
  border-bottom:1px solid #e2e8f1;
  box-shadow:0 2px 12px #203b6105;
}

.ap-brand-area {
  display:flex;
  align-items:center;
  gap:12px;
  min-width:0;
}

.ap-term-control {
  display:flex;
  align-items:center;
  gap:12px;
  flex-shrink:0;
}

.ap-term-control label {
  color:#718096;
  font-size:12px;
  font-weight:600;
}

.ap-term-control select {
  background:#edf3fc;
  color:#31568a;
  font-weight:700;
  border-color:#dce6f5;
}

.ap-menu-toggle {
  flex-shrink:0;
  box-shadow:none;
}

.ap-icon {
  display:inline-block;
  vertical-align:middle;
  flex-shrink:0;
}

.app > main {
  min-width:0;
}

/* SIDEBAR */

.app > nav.ap-sidebar {
  background:#fff;
  scrollbar-width:thin;
  scrollbar-color:#dce5f1 transparent;
  gap:12px;
  padding:16px 12px;
}

.ap-sidebar .ap-nav-group {
  width:100%;
  display:flex;
  flex-direction:column;
  gap:4px;
  padding-bottom:10px;
  border-bottom:1px solid #edf0f5;
}

.ap-sidebar .ap-nav-heading {
  color:#718096;
  font-weight:750;
  font-size:9px;
  letter-spacing:1.05px;
  text-transform:uppercase;
  padding:9px 10px 6px;
}

.app > nav.ap-sidebar .ap-nav-item {
  display:flex;
  align-items:center;
  gap:10px;
  text-align:left;
  white-space:normal;
  min-height:45px;
  padding:6px 8px;
  background:transparent;
  color:#43536b;
  font-size:12px;
  border:1px solid transparent;
  border-radius:11px;
  cursor:pointer;
  transition:background .18s,border-color .18s;
}

.ap-sidebar .ap-nav-icon {
  display:grid;
  place-items:center;
  flex-shrink:0;
  width:33px;
  height:33px;
  border-radius:10px;
}

.ap-nav-label {
  flex:1;
  min-width:0;
  line-height:1.4;
  font-weight:600;
}

.ap-nav-current {
  display:grid;
  place-items:center;
  color:#416ac3;
}

.app > nav.ap-sidebar .ap-nav-item:hover {
  background:#f5f8fd;
  border-color:#edf1f7;
}

.app > nav.ap-sidebar .ap-nav-item.active {
  background:#edf2ff;
  border-color:#dfe8fa;
  color:#315db2;
  box-shadow:inset 3px 0 #527fc4;
}

.ap-nav-item.active .ap-nav-label {
  font-weight:750;
}

.ap-sidebar-bottom {
  display:flex;
  align-items:center;
  gap:8px;
  color:#6e8095;
  padding:12px 8px;
  font-size:10px;
}

.ap-sidebar-bottom svg {
  color:#328c70;
}

.ap-sidebar-mobile-header {
  display:none;
}

.ap-close-menu {
  display:grid;
  place-items:center;
  width:33px;
  height:33px;
  padding:5px;
  background:#edf2f9;
  color:#52647c;
  flex-shrink:0;
}

.ap-sidebar-brand {
  display:flex;
  align-items:center;
  gap:8px;
  color:#203b61;
  font-size:13px;
}

.ap-sidebar-logo {
  display:grid;
  place-items:center;
  width:34px;
  height:34px;
  color:white;
  border-radius:11px;
  background:linear-gradient(135deg,#31568a,#7296ce);
}

/* COLOUR-CODED ICONS */

.app .icon-blue {
  background:#e8efff;
  color:#416ac3;
}

.app .icon-green {
  background:#e0f5e9;
  color:#27865d;
}

.app .icon-purple {
  background:#eee7fc;
  color:#8054c0;
}

.app .icon-gold {
  background:#fff2cf;
  color:#a67821;
}

.app .icon-orange {
  background:#fff0dd;
  color:#b17a32;
}

.app .icon-teal {
  background:#ddf4f3;
  color:#278b87;
}

.app .icon-coral {
  background:#fce8e8;
  color:#b94d59;
}

.app .icon-sky {
  background:#e1f0fa;
  color:#3979a5;
}

.app .icon-indigo {
  background:#e8e9fc;
  color:#6459b8;
}

.app .icon-slate {
  background:#eceef4;
  color:#59677e;
}

/* HOMEPAGE */

.app .hero.ap-home-hero {
  min-height:255px;
  padding:35px;
  border-radius:23px;
  background:
    linear-gradient(
      90deg,
      #142f55ed,
      #203b61a6,
      #203b6122
    ),
    url("./images/WZJsRet.jpeg")
    center/cover;
}

.ap-hero-content {
  max-width:520px;
}

.app .ap-home-hero h1 {
  margin:0 0 12px;
  color:white;
  line-height:1.2;
  font-size:clamp(27px,3vw,39px);
}

.app .ap-home-hero p {
  color:#e3edff;
  margin:0;
  font-size:15px;
  font-weight:400;
}

.app .ap-section-heading {
  margin:27px 0 16px;
}

.app .ap-section-heading h2 {
  font-size:20px;
  font-weight:750;
  color:#203b61;
}

/* ORIGINAL PHOTOGRAPHIC CARDS */

.app .ap-home-tiles {
  margin:0 0 25px;
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:18px;
}

.app .ap-home-tiles .tile {
  min-width:0;
  background:white;
  border:1px solid #e0e7ef;
  border-radius:18px;
  padding:0;
  overflow:hidden;
  box-shadow:0 5px 18px #203b6108;
}

.app .ap-home-tiles .tile:hover {
  transform:translateY(-4px);
  box-shadow:0 10px 26px #203b6118;
}

.ap-tile-visual {
  position:relative;
  width:100%;
  aspect-ratio:1.65;
  overflow:hidden;
  display:grid;
  place-items:center;
}

.ap-image-fallback {
  position:absolute;
  inset:0;
  display:grid;
  place-items:center;
}

.ap-image-fallback svg {
  width:62px;
  height:62px;
  stroke-width:1.4;
}

.app .ap-tile-visual .tile-photo {
  position:relative;
  display:block;
  width:100%;
  height:100%;
  object-fit:cover;
  aspect-ratio:auto;
  background:transparent;
  transition:transform .4s ease;
}

.ap-home-tiles .tile:hover .tile-photo {
  transform:scale(1.035);
}

.app .ap-home-tiles .tile-content {
  min-height:91px;
  padding:15px;
  gap:11px;
}

.app .ap-home-tiles .tile-icon {
  width:42px;
  height:42px;
  border-radius:12px;
  flex-shrink:0;
  margin:0;
  display:grid;
  place-items:center;
}

.app .ap-home-tiles .tile-icon svg {
  width:22px;
  height:22px;
}

.app .ap-home-tiles .tile-text h3 {
  font-size:15px;
  color:#203b61;
  line-height:1.4;
  font-weight:750;
  margin:0 0 5px;
}

.app .ap-home-tiles .tile-text p {
  color:#718096;
  font-size:11px;
  font-weight:400;
  line-height:1.6;
}

.app .ap-home-tiles .tile-arrow {
  color:#8193ad;
}

/* CLASS SELECTOR */

.ap-class-selector {
  display:flex;
  align-items:center;
  gap:12px;
  padding:14px;
  margin:0 0 17px;
  border:1px solid #dfe7f0;
  background:white;
  border-radius:15px;
  box-shadow:0 4px 14px #203b6105;
}

.ap-selector-icon {
  display:grid;
  place-items:center;
  width:43px;
  height:43px;
  flex-shrink:0;
  border-radius:13px;
  background:#eaf0fc;
  color:#416eac;
}

.ap-selector-content {
  flex:1;
  min-width:0;
}

.ap-selector-content label {
  display:block;
  color:#718096;
  font-size:10px;
  font-weight:700;
  margin-bottom:5px;
}

.ap-selector-content select {
  width:100%;
  padding:10px;
  border:1px solid #e1e7ef;
  border-radius:9px;
  background:#f7f9fc;
  color:#203b61;
  font-weight:650;
}

.ap-class-size {
  color:#64748b;
  font-size:11px;
  white-space:nowrap;
  padding:8px 10px;
  border-radius:8px;
  background:#f0f4fa;
}

.ap-configuration {
  display:flex;
  align-items:center;
  gap:9px;
  background:#edf3fc;
  border:1px solid #dce6f4;
  padding:12px 15px;
  border-radius:11px;
  color:#45668f;
  font-size:12px;
  margin-bottom:18px;
}

/* PAGE HEADINGS */

.ap-page-heading {
  display:flex;
  align-items:center;
  gap:14px;
  margin-bottom:20px;
}

.ap-page-heading h1 {
  color:#203b61;
  margin:0;
  line-height:1.3;
  font-weight:750;
}

.ap-page-icon {
  display:grid;
  place-items:center;
  width:55px;
  height:55px;
  border-radius:16px;
  flex-shrink:0;
}

/* EMPTY STATES */

.ap-empty {
  display:flex;
  flex-direction:column;
  align-items:center;
  text-align:center;
  padding:35px 20px;
  gap:11px;
}

.ap-empty-icon {
  width:75px;
  height:75px;
  border-radius:23px;
  display:grid;
  place-items:center;
}

.ap-empty h2,
.ap-empty h3,
.ap-empty p {
  margin:0;
}

.ap-empty p {
  color:#718096;
  font-size:13px;
}

.ap-empty button {
  margin-top:8px;
}

/* DATA NOTICE */

.ap-data-notice {
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:15px;
  background:#fff7e9;
  color:#8b692f;
  border:1px solid #eddfc3;
  border-radius:12px;
  margin-top:20px;
}

.ap-data-notice p {
  font-size:12px;
  line-height:1.6;
  margin:0;
}

/* DESKTOP */

@media(min-width:1000px) {
  .app {
    grid-template-columns:244px minmax(0,1fr);
  }

  .app > header.ap-header {
    height:86px;
  }

  .app > nav.ap-sidebar {
    top:86px;
    height:calc(100vh - 86px);
    display:flex;
    flex-direction:column;
    visibility:visible;
    transform:none;
  }

  .ap-menu-toggle,
  .ap-nav-backdrop,
  .ap-sidebar-mobile-header {
    display:none!important;
  }
}

@media(max-width:1250px) {
  .app .ap-home-tiles {
    grid-template-columns:repeat(2,minmax(0,1fr));
  }
}

/* TABLET AND MOBILE SIDEBAR */

@media(max-width:999px) {
  .app > header.ap-header {
    position:sticky;
    top:0;
    z-index:50;
  }

  .app > nav.ap-sidebar {
    width:274px;
    max-width:85vw;
    height:100dvh;
    visibility:hidden;
    transform:translateX(-105%);
    transition:transform .25s ease,visibility .25s ease;
  }

  .app.nav-open > nav.ap-sidebar {
    visibility:visible;
    transform:translateX(0);
  }

  .ap-sidebar-mobile-header {
    display:flex;
    align-items:center;
    justify-content:space-between;
    padding:8px 4px 14px;
    border-bottom:1px solid #e5e9f1;
    gap:7px;
  }

  .ap-term-control label {
    display:none;
  }

  .ap-menu-toggle {
    display:grid;
    place-items:center;
  }

  .app .ap-home-tiles {
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:14px;
  }
}

@media(max-width:600px) {
  .ap-brand-area {
    gap:8px;
  }

  .ap-menu-toggle {
    width:35px;
    height:35px;
    padding:6px;
  }

  .app > header.ap-header {
    padding:11px;
    gap:8px;
  }

  .app .brand {
    gap:7px;
  }

  .app .brand h2 {
    font-size:16px;
  }

  .app .brand small {
    font-size:9px;
  }

  .app .logo {
    width:35px;
    height:35px;
    border-radius:11px;
  }

  .app .logo svg {
    width:22px;
    height:22px;
  }

  .app .hero.ap-home-hero {
    min-height:230px;
    padding:24px;
  }

  .app .ap-home-hero h1 {
    font-size:27px;
  }

  .app .ap-home-hero p {
    font-size:13px;
  }

  .app .ap-home-tiles {
    gap:11px;
  }

  .app .ap-home-tiles .tile-content {
    padding:11px 9px;
    gap:8px;
  }

  .app .ap-home-tiles .tile {
    border-radius:14px;
  }

  .app .ap-home-tiles .tile-icon {
    width:33px;
    height:33px;
    border-radius:9px;
  }

  .app .ap-home-tiles .tile-icon svg {
    width:18px;
    height:18px;
  }

  .app .ap-home-tiles .tile-text h3 {
    font-size:13px;
  }

  .app .ap-home-tiles .tile-text p {
    font-size:10px;
  }

  .app .ap-home-tiles .tile-arrow {
    display:none;
  }

  .ap-page-icon {
    width:46px;
    height:46px;
  }

  .ap-page-heading {
    gap:10px;
  }

  .ap-page-heading h1 {
    font-size:23px;
  }

  .ap-class-selector {
    padding:11px;
    gap:8px;
  }

  .ap-class-size {
    font-size:10px;
    padding:7px;
  }
}

@media(max-width:380px) {
  .brand small {
    display:none;
  }

  .app .brand h2 {
    font-size:14px;
  }

  .app .ap-home-tiles {
    grid-template-columns:1fr;
  }

  .ap-class-size {
    display:none;
  }
}


/* DESIGNER SIGNATURE */
.app > footer.ap-designer-footer {
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:7px;
  padding:24px 16px 22px;
  text-align:center;
  background:linear-gradient(135deg,#fff,#f0f7fa);
  border-top:1px solid #e0e7ef;
  color:#315b99;
  height:auto;
  min-height:150px;
}
.ap-designer-ornament {
  display:flex;
  align-items:center;
  gap:12px;
  color:#a47c39;
  font-size:11px;
}
.ap-designer-ornament span {
  width:48px;
  height:1px;
  background:#c5a36b;
}
.ap-designer-label {
  font-size:11px;
  font-weight:700;
  letter-spacing:3px;
  text-transform:uppercase;
  color:#526784;
}
.ap-designer-name {
  font-family:'Great Vibes','Segoe Script','Brush Script MT',cursive;
  font-size:clamp(42px,7vw,58px);
  font-weight:400;
  line-height:1.4;
  color:#315b99;
  padding:0 12px;
  overflow-wrap:anywhere;
}
.ap-designer-app {
  border-top:1px solid #c5a36b;
  padding-top:8px;
  font-size:10px;
  font-weight:700;
  letter-spacing:2px;
  text-transform:uppercase;
  color:#23766f;
}

/* PRINTING */

@media print {
  .app {
    display:block!important;
  }

  .app > header,
  .app > nav,
  .app > footer,
  .ap-nav-backdrop,
  .ap-menu-toggle,
  .ap-data-notice,
  .ap-class-selector {
    display:none!important;
  }

  .app > main {
    padding:0!important;
    margin:0!important;
    max-width:none!important;
    width:100%!important;
    background:white!important;
  }

  body:has(.diagnostic-page) .cd-no-print,
  body:has(.an-report) .an-no-print,
  body:has(.ar-container) .ar-no-print {
    display:none!important;
  }
}

@media(prefers-reduced-motion:reduce) {
  .ap-sidebar,
  .ap-nav-item,
  .tile,
  .tile-photo {
    transition:none!important;
  }
}

`;

// ==========================================
// INDIVIDUAL ASSESSMENT DESIGN
// ==========================================

const individualCSS = `

.iap-container {
  min-width:0;
  color:#263a55;
}

.iap-container * {
  box-sizing:border-box;
}

.iap-container h2,
.iap-container h3,
.iap-container p {
  margin:0;
}

/* PUPIL PROFILE */

.iap-profile {
  position:relative;
  overflow:hidden;
  isolation:isolate;
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:22px;
  padding:25px;
  border-radius:22px;
  border:1px solid #dedcf0;
  background:
    radial-gradient(
      circle at 95% 0%,
      #ddd8f6 0%,
      transparent 40%
    ),
    linear-gradient(
      120deg,
      #eeedf9,
      #f8f9fd 65%,
      #f2f0fb
    );
  margin-bottom:19px;
}

.iap-profile-main {
  display:flex;
  align-items:center;
  gap:17px;
  min-width:0;
  flex:1 1 240px;
}

.iap-avatar {
  width:79px;
  height:79px;
  flex-shrink:0;
  display:grid;
  place-items:center;
  border:4px solid #ffffffa8;
  border-radius:24px;
  background:linear-gradient(145deg,#8871c7,#5f65ad);
  color:white;
  font-size:28px;
  font-weight:800;
  box-shadow:0 6px 16px #7164a72b;
}

.iap-profile-info {
  flex:1;
  min-width:0;
}

.iap-profile-info h2 {
  color:#303e65;
  font-size:25px;
  font-weight:800;
  letter-spacing:-.6px;
  overflow-wrap:anywhere;
  margin-bottom:8px;
}

.iap-profile-meta {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:7px;
  color:#717e9e;
  font-size:12px;
}

.iap-meta-dot {
  width:4px;
  height:4px;
  background:#a3abc0;
  border-radius:50%;
}

.iap-record-label {
  display:flex;
  align-items:center;
  gap:6px;
  font-size:11px;
  color:#7a70a3;
  margin-top:9px;
  line-height:1.6;
}

.iap-record-label svg {
  flex-shrink:0;
}

/* NAVIGATION */

.iap-pupil-navigation {
  flex:1 1 240px;
  max-width:350px;
  min-width:0;
}

.iap-navigation-label {
  color:#7f86a1;
  font-size:11px;
  font-weight:700;
  margin-bottom:7px;
  text-align:center;
}

.iap-navigation-controls {
  display:flex;
  align-items:stretch;
  gap:7px;
}

.iap-container .iap-navigation-controls button {
  display:grid;
  place-items:center;
  background:#ffffff;
  color:#7162b0;
  border:1px solid #dedcf0;
  border-radius:11px;
  min-width:42px;
  padding:10px;
  flex-shrink:0;
}

.iap-navigation-controls select {
  flex:1;
  width:100%;
  min-width:0;
  padding:10px 9px;
  border:1px solid #dedcf0;
  border-radius:11px;
  background:white;
  font-size:13px;
  font-weight:700;
  color:#3f4c70;
}

/* PERFORMANCE SUMMARY */

.iap-performance-grid {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:12px;
  margin-bottom:25px;
}

.iap-summary {
  background:white;
  border:1px solid #e0e7ef;
  border-radius:18px;
  padding:17px;
  min-width:0;
  box-shadow:0 4px 15px #192b4505;
}

.iap-summary-mark {
  background:linear-gradient(140deg,#edf3ff,#fafcff);
  border-color:#dbe5f7;
}

.iap-summary-coverage {
  background:linear-gradient(140deg,#edf8f2,#fcfefd);
  border-color:#dcece3;
}

.iap-summary-academic {
  background:linear-gradient(140deg,#f1edf9,#fcfbff);
  border-color:#e5def2;
}

.iap-summary-top {
  display:flex;
  align-items:center;
  gap:10px;
  min-height:43px;
  margin-bottom:17px;
}

.iap-summary-icon {
  width:40px;
  height:40px;
  border-radius:12px;
  display:grid;
  place-items:center;
  flex-shrink:0;
}

.iap-summary-top small {
  color:#667790;
  font-size:11px;
  font-weight:650;
  line-height:1.5;
}

.iap-mark-value {
  display:flex;
  align-items:baseline;
  justify-content:center;
  gap:5px;
  margin:9px 0 13px;
}

.iap-mark-value strong {
  font-size:clamp(29px,3.2vw,42px);
  letter-spacing:-1.6px;
  line-height:1.15;
  color:#4169aa;
  font-variant-numeric:tabular-nums;
}

.iap-mark-value > span {
  color:#8a99b0;
  font-size:15px;
  font-weight:600;
}

.iap-summary-academic .iap-mark-value strong {
  color:#8563b2;
}

.iap-mark-status {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:5px;
  width:fit-content;
  max-width:100%;
  padding:6px 9px;
  margin:auto;
  border-radius:8px;
  font-size:10px;
  font-weight:650;
  line-height:1.5;
}

.iap-complete {
  background:#dff3e7;
  color:#287c58;
}

.iap-incomplete {
  background:#fff0d9;
  color:#a17b32;
}

.iap-academic-note {
  color:#8b7aab;
  font-size:10px;
  line-height:1.6;
  text-align:center;
}

/* COVERAGE RING */

.iap-coverage-content {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:12px;
  flex-wrap:wrap;
}

.iap-coverage-ring {
  width:81px;
  height:81px;
  flex-shrink:0;
  border-radius:50%;
  padding:7px;
  display:grid;
  place-items:center;
}

.iap-coverage-inner {
  background:#ffffff;
  border-radius:50%;
  width:100%;
  height:100%;
  display:grid;
  place-items:center;
}

.iap-coverage-inner strong {
  font-size:16px;
  letter-spacing:-.6px;
  color:#27865d;
  font-variant-numeric:tabular-nums;
}

.iap-coverage-inner strong span {
  font-size:10px;
  margin-left:1px;
}

.iap-coverage-text {
  text-align:center;
}

.iap-coverage-text strong {
  display:block;
  color:#27865d;
  font-size:23px;
  margin-bottom:5px;
}

.iap-coverage-text small {
  display:block;
  color:#7b9589;
  font-size:10px;
}

/* CRITERIA */

.iap-assessment-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin:0 0 15px;
}

.iap-assessment-heading h2 {
  color:#304866;
  font-size:20px;
  margin-bottom:6px;
}

.iap-assessment-heading p {
  color:#8190a5;
  font-size:12px;
}

.iap-criteria-grid {
  display:grid;
  grid-template-columns:
    repeat(auto-fit,minmax(min(100%,330px),1fr));
  gap:14px;
  align-items:start;
}

.iap-criterion-card {
  --iap-accent:#527fc4;
  min-width:0;
  background:white;
  border:1px solid #e0e7ef;
  border-top:3px solid var(--iap-accent);
  border-radius:17px;
  padding:17px;
  box-shadow:0 4px 15px #192b4505;
}

.iap-color-blue { --iap-accent:#6388cd; }
.iap-color-teal { --iap-accent:#4caaa1; }
.iap-color-purple { --iap-accent:#a184d1; }
.iap-color-orange { --iap-accent:#dfad6f; }
.iap-color-green { --iap-accent:#58a984; }
.iap-color-gold { --iap-accent:#d8b35c; }
.iap-color-sky { --iap-accent:#68a5d0; }

.iap-criterion-header {
  display:flex;
  align-items:center;
  gap:11px;
  min-height:47px;
  margin-bottom:17px;
}

.iap-criterion-icon {
  display:grid;
  place-items:center;
  width:45px;
  height:45px;
  flex-shrink:0;
  border-radius:13px;
}

.iap-criterion-name {
  flex:1;
  min-width:0;
  overflow-wrap:anywhere;
}

.iap-criterion-name h3 {
  color:#2b4261;
  font-size:15px;
  line-height:1.4;
  margin-bottom:5px;
  font-weight:750;
}

.iap-criterion-name small {
  color:#8996aa;
  font-size:10px;
}

.iap-criterion-mark {
  display:flex;
  align-items:baseline;
  gap:3px;
  flex-shrink:0;
  white-space:nowrap;
}

.iap-criterion-mark strong {
  color:var(--iap-accent);
  font-size:22px;
  font-weight:800;
  font-variant-numeric:tabular-nums;
}

.iap-criterion-mark span {
  font-size:11px;
  color:#8c9aaf;
  font-weight:600;
}

/* CRITERION PROGRESS */

.iap-criterion-progress {
  display:flex;
  align-items:center;
  gap:11px;
}

.iap-criterion-track {
  flex:1;
  height:7px;
  background:#edf1f6;
  border-radius:20px;
  overflow:hidden;
}

.iap-criterion-track > div {
  height:100%;
  background:var(--iap-accent);
  border-radius:20px;
  transition:width .2s ease;
}

.iap-criterion-progress > span {
  color:#8695aa;
  font-size:10px;
  font-weight:650;
  white-space:nowrap;
}

/* OBSERVATION COUNTS */

.iap-counts {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:8px;
  margin-top:13px;
}

.iap-counts > span {
  display:flex;
  align-items:center;
  gap:5px;
  font-size:11px;
  font-weight:600;
  padding:5px 8px;
  border-radius:7px;
}

.iap-count-positive {
  background:#ecf8f0;
  color:#288661;
}

.iap-count-negative {
  background:#fff0f3;
  color:#b75569;
}

/* ASSESSMENT CONTROLS */

.iap-actions {
  display:grid;
  grid-template-columns:1fr 1fr 43px;
  gap:7px;
  margin-top:17px;
}

.iap-container .iap-actions button {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  border-radius:10px;
  min-height:45px;
  padding:10px 6px;
  border:1px solid transparent;
  font-size:12px;
  font-weight:700;
  touch-action:manipulation;
}

.iap-container .iap-positive {
  background:#e0f4e8;
  color:#247c52;
  border-color:#cce9d8;
}

.iap-container .iap-negative {
  background:#fce7ec;
  color:#b84f64;
  border-color:#f2d2da;
}

.iap-container .iap-undo {
  background:#f0ebf9;
  color:#8663b2;
  border-color:#e6ddf4;
  padding:8px;
}

.iap-actions button:hover:not(:disabled) {
  filter:brightness(.96);
}

.iap-actions button:active:not(:disabled) {
  transform:scale(.96);
}

/* EXPANDABLE OBSERVATION EVIDENCE */

.iap-evidence {
  margin-top:15px;
  border-top:1px solid #edf0f5;
  padding-top:11px;
}

.iap-evidence summary {
  display:flex;
  align-items:center;
  gap:7px;
  color:#8695ac;
  font-size:11px;
  font-weight:600;
  cursor:pointer;
  list-style:none;
}

.iap-evidence summary::-webkit-details-marker {
  display:none;
}

.iap-evidence summary > span {
  flex:1;
}

.iap-evidence[open] summary > svg:last-child {
  transform:rotate(180deg);
}

.iap-evidence-items {
  display:flex;
  flex-wrap:wrap;
  gap:5px;
  max-height:145px;
  overflow-y:auto;
  margin-top:13px;
}

.iap-evidence-items > span {
  width:26px;
  height:26px;
  border-radius:7px;
  display:grid;
  place-items:center;
  flex-shrink:0;
}

.iap-evidence-positive {
  color:#288661;
  background:#e0f4e8;
}

.iap-evidence-negative {
  color:#b84f64;
  background:#fce7ec;
}

/* ASSESSMENT INFORMATION */

.iap-note {
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:15px;
  margin-top:20px;
  border:1px solid #e2e9f2;
  background:#f0f4fa;
  color:#74849c;
  border-radius:12px;
}

.iap-note svg {
  color:#6e8aaf;
  flex-shrink:0;
}

.iap-note p {
  font-size:11px;
  line-height:1.75;
}

.iap-empty {
  padding:25px;
  text-align:center;
  color:#74849c;
  background:white;
  border:1px dashed #dce5ef;
  border-radius:14px;
  font-size:13px;
}

/* TABLET */

@media(max-width:1050px) {
  .iap-profile {
    padding:20px;
    gap:17px;
  }

  .iap-summary {
    padding:14px;
  }

  .iap-summary-top {
    gap:8px;
  }

  .iap-summary-icon {
    width:35px;
    height:35px;
  }

  .iap-summary-top small {
    font-size:10px;
  }

  .iap-coverage-content {
    gap:8px;
  }

  .iap-coverage-ring {
    width:72px;
    height:72px;
    padding:6px;
  }
}

@media(max-width:850px) {
  .iap-pupil-navigation {
    max-width:none;
    flex:1 1 100%;
  }
}

/* MOBILE */

@media(max-width:600px) {
  .iap-performance-grid {
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }

  .iap-summary-academic {
    grid-column:1/-1;
  }

  .iap-summary-academic .iap-summary-top {
    margin-bottom:6px;
  }

  .iap-summary-academic .iap-mark-value {
    margin:10px 0;
  }

  .iap-profile {
    padding:17px;
    border-radius:17px;
    gap:15px;
  }

  .iap-profile-main {
    gap:12px;
  }

  .iap-avatar {
    width:62px;
    height:62px;
    font-size:22px;
    border-radius:19px;
  }

  .iap-profile-info h2 {
    font-size:21px;
  }

  .iap-record-label {
    font-size:10px;
  }

  .iap-summary {
    padding:12px;
    border-radius:15px;
  }

  .iap-summary-icon {
    width:32px;
    height:32px;
    border-radius:10px;
  }

  .iap-summary-icon svg {
    width:18px;
    height:18px;
  }

  .iap-summary-top {
    gap:7px;
    margin-bottom:12px;
  }

  .iap-mark-value strong {
    font-size:33px;
  }

  .iap-mark-value > span {
    font-size:12px;
  }

  .iap-coverage-content {
    flex-direction:column;
    gap:7px;
  }

  .iap-coverage-text strong {
    font-size:17px;
    margin-bottom:2px;
  }

  .iap-coverage-ring {
    width:73px;
    height:73px;
  }

  .iap-criteria-grid {
    grid-template-columns:1fr;
    gap:12px;
  }

  .iap-criterion-card {
    padding:14px;
    border-radius:15px;
  }

  .iap-criterion-name h3 {
    font-size:14px;
  }

  .iap-criterion-icon {
    width:40px;
    height:40px;
  }

  .iap-criterion-mark strong {
    font-size:20px;
  }
}

@media(max-width:380px) {
  .iap-profile-info h2 {
    font-size:19px;
  }

  .iap-actions {
    grid-template-columns:1fr 1fr 39px;
    gap:6px;
  }

  .iap-container .iap-actions button {
    font-size:11px;
  }

  .iap-actions button svg {
    width:17px;
    height:17px;
  }

  .iap-criterion-header {
    gap:8px;
  }
}

@media(prefers-reduced-motion:reduce) {
  .iap-container button,
  .iap-criterion-track > div {
    transition:none!important;
  }
}

`;
