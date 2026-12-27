import React, { useState, useEffect, useRef } from "react";

type Pupil = {
  id: string;
  name: string;
};

type Props = {
  className: string;
  pupils: Pupil[];
};

type Outcome = "correct" | "incorrect" | "skip";

type Result = {
  pupilId: string;
  name: string;
  outcome: Outcome;
  points: number;
};

const COLORS = [
  "#3459d4",
  "#c64069",
  "#16866a",
  "#b47b17",
  "#8650c7",
  "#117eac",
  "#c45c35",
  "#385978",
  "#a74681",
  "#3f8556",
  "#596bb7",
  "#97603c",
];

type IconName =
  | "trophy"
  | "users"
  | "check"
  | "cross"
  | "star"
  | "settings"
  | "clock"
  | "refresh"
  | "undo"
  | "history"
  | "play"
  | "pause"
  | "arrow"
  | "chevron"
  | "trash"
  | "target";

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    trophy: (
      <>
        <path d="M8 3h8v7a4 4 0 0 1-8 0V3Z" />
        <path d="M8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 14v5M8 21h8M10 19h4" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    cross: <path d="m6 6 12 12M18 6 6 18" />,
    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <circle cx="12" cy="12" r="8" />
        <path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 8a8 8 0 0 0-14-2L3 10M3 4v6h6M4 16a8 8 0 0 0 14 2l3-4M15 14h6v6" />
      </>
    ),
    undo: <path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6" />,
    history: (
      <>
        <path d="M3 12a9 9 0 1 1 3 7M3 5v7h7M12 7v5l4 2" />
      </>
    ),
    play: <path d="m8 5 12 7-12 7V5Z" />,
    pause: <path d="M9 5v14M15 5v14" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" />
      </>
    ),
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
      {paths[name]}
    </svg>
  );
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

export default function QuizArena({ className, pupils }: Props) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState<Pupil | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  const [absent, setAbsent] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [round, setRound] = useState(1);
  const [roundStart, setRoundStart] = useState(0);
  const [fairMode, setFairMode] = useState(true);
  const [points, setPoints] = useState(10);
  const [message, setMessage] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [duration, setDuration] = useState(30);
  const [remaining, setRemaining] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);

  const spinTimer = useRef<number | null>(null);
  const celebrationTimer = useRef<number | null>(null);
  const spinLock = useRef(false);
  const resultLock = useRef(false);
  const deadline = useRef(0);
  const remainingMs = useRef(30000);

  useEffect(() => {
    return () => {
      if (spinTimer.current !== null) {
        window.clearTimeout(spinTimer.current);
      }

      if (celebrationTimer.current !== null) {
        window.clearTimeout(celebrationTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) return;

    const interval = window.setInterval(() => {
      const ms = Math.max(0, deadline.current - Date.now());

      remainingMs.current = ms;
      setRemaining(Math.ceil(ms / 1000));

      if (ms === 0) {
        setTimerRunning(false);
        setMessage("Time is up! Evaluate the pupil's answer.");
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const present = pupils.filter((p) => !absent.includes(p.id));

  const eligible = present.filter((p) => !fairMode || !used.includes(p.id));

  const completed = present.filter((p) => used.includes(p.id)).length;

  const progress = present.length
    ? Math.round((completed / present.length) * 100)
    : 0;

  const correctCount = results.filter((r) => r.outcome === "correct").length;

  const incorrectCount = results.filter(
    (r) => r.outcome === "incorrect"
  ).length;

  const skippedCount = results.filter((r) => r.outcome === "skip").length;

  const totalPoints = results.reduce((sum, r) => sum + r.points, 0);

  const scores = new Map<string, number>();

  results.forEach((r) => {
    scores.set(r.pupilId, (scores.get(r.pupilId) || 0) + r.points);
  });

  const leaderboard = [...pupils].sort(
    (a, b) =>
      (scores.get(b.id) || 0) - (scores.get(a.id) || 0) ||
      a.name.localeCompare(b.name)
  );

  const locked = spinning || selected !== null;

  const roundComplete =
    fairMode &&
    present.length > 0 &&
    eligible.length === 0 &&
    !selected &&
    !spinning;

  const wheelPupils = eligible;

  const angle = 360 / Math.max(1, wheelPupils.length);

  const wheelBackground = wheelPupils.length
    ? `conic-gradient(${wheelPupils
        .map(
          (_, i) =>
            `${COLORS[i % COLORS.length]} ${i * angle}deg ${(i + 1) * angle}deg`
        )
        .join(",")})`
    : "#334155";

  function labelForWheel(pupil: Pupil) {
    if (wheelPupils.length > 32) {
      return initials(pupil.name);
    }

    if (wheelPupils.length > 18) {
      const parts = pupil.name.trim().split(/\s+/);

      return (
        parts[0] + (parts.length > 1 ? ` ${parts[parts.length - 1][0]}.` : "")
      );
    }

    return pupil.name;
  }

  function clearCelebration() {
    if (celebrationTimer.current !== null) {
      window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = null;
    }

    setCelebrate(false);
  }

  function resetTimer() {
    setTimerRunning(false);
    remainingMs.current = duration * 1000;
    setRemaining(duration);
  }

  function startTimer() {
    if (!selected || spinning || remainingMs.current <= 0) {
      return;
    }

    deadline.current = Date.now() + remainingMs.current;
    setTimerRunning(true);
  }

  function pauseTimer() {
    remainingMs.current = Math.max(0, deadline.current - Date.now());

    setRemaining(Math.ceil(remainingMs.current / 1000));
    setTimerRunning(false);
  }

  function spin() {
    if (spinLock.current || spinning || selected || !eligible.length) {
      return;
    }

    spinLock.current = true;
    resultLock.current = false;

    const index = Math.floor(Math.random() * wheelPupils.length);

    const winner = wheelPupils[index];

    const target = (360 - (index + 0.5) * angle + 360) % 360;

    const current = ((rotation % 360) + 360) % 360;

    const delta = (target - current + 360) % 360;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    clearCelebration();
    resetTimer();
    setMessage("");
    setSpinning(true);

    setRotation(rotation + 1800 + delta);

    spinTimer.current = window.setTimeout(
      () => {
        setSelected(winner);
        setSpinning(false);
        spinLock.current = false;
        spinTimer.current = null;
      },
      reducedMotion ? 100 : 4200
    );
  }

  function evaluate(outcome: Outcome) {
    if (!selected || spinning || resultLock.current) {
      return;
    }

    resultLock.current = true;

    const earned = outcome === "correct" ? points : 0;

    setResults((old) => [
      ...old,
      {
        pupilId: selected.id,
        name: selected.name,
        outcome,
        points: earned,
      },
    ]);

    setUsed((old) => (old.includes(selected.id) ? old : [...old, selected.id]));

    resetTimer();
    clearCelebration();

    if (outcome === "correct") {
      setMessage(`Excellent, ${selected.name}! +${earned} points`);

      setCelebrate(true);

      celebrationTimer.current = window.setTimeout(() => {
        setCelebrate(false);
        celebrationTimer.current = null;
      }, 2500);
    } else if (outcome === "incorrect") {
      setMessage(`Good effort, ${selected.name}! Keep learning.`);
    } else {
      setMessage(`${selected.name}'s turn was skipped.`);
    }

    setSelected(null);
  }

  function toggleAbsent(id: string) {
    if (locked) return;

    setAbsent((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  }

  function undoLast() {
    if (locked || results.length <= roundStart) return;

    const last = results[results.length - 1];
    const updated = results.slice(0, -1);

    setResults(updated);

    setUsed(
      Array.from(new Set(updated.slice(roundStart).map((r) => r.pupilId)))
    );

    clearCelebration();

    setMessage(`Last result for ${last.name} was undone.`);
  }

  function newRound() {
    if (locked) return;

    if (
      completed > 0 &&
      completed < present.length &&
      !window.confirm("Start a new round before everyone has participated?")
    ) {
      return;
    }

    setRound((old) => old + 1);
    setRoundStart(results.length);
    setUsed([]);
    setSelected(null);
    clearCelebration();
    resetTimer();
    setMessage("A new round has started!");
  }

  function resetGame() {
    if (spinning) return;

    if (
      !window.confirm(
        "Reset the competition? All current quiz points will be cleared."
      )
    ) {
      return;
    }

    setResults([]);
    setUsed([]);
    setSelected(null);
    setRound(1);
    setRoundStart(0);
    setMessage("");
    clearCelebration();
    resetTimer();
    resultLock.current = false;
  }

  const statistics: {
    icon: IconName;
    value: number;
    label: string;
    colour: string;
  }[] = [
    {
      icon: "users",
      value: present.length,
      label: "Present pupils",
      colour: "blue",
    },
    {
      icon: "check",
      value: correctCount,
      label: "Correct answers",
      colour: "green",
    },
    {
      icon: "cross",
      value: incorrectCount,
      label: "Incorrect answers",
      colour: "rose",
    },
    {
      icon: "star",
      value: totalPoints,
      label: "Total points",
      colour: "gold",
    },
  ];

  return (
    <div className="qa-container">
      <style>{quizCSS}</style>

      {/* PAGE HEADING */}

      <div className="qa-page-heading">
        <div className="qa-page-title">
          <div className="qa-title-icon">
            <Icon name="trophy" size={29} />
          </div>

          <div>
            <h1>Quiz Arena</h1>
            <p>{className} · Classroom competition</p>
          </div>
        </div>

        <button
          className="qa-settings-toggle"
          aria-expanded={showSettings}
          onClick={() => setShowSettings((old) => !old)}
        >
          <Icon name="settings" size={18} />
          Settings
          <Icon name="chevron" size={15} />
        </button>
      </div>

      {/* COMPETITION SETTINGS */}

      {showSettings && (
        <section className="qa-panel qa-settings-panel">
          <div className="qa-settings-grid">
            <label>
              Selection mode
              <select
                value={fairMode ? "fair" : "random"}
                disabled={locked}
                onChange={(e) => setFairMode(e.target.value === "fair")}
              >
                <option value="fair">Fair rotation</option>
                <option value="random">Random selection</option>
              </select>
            </label>

            <label>
              Points per correct answer
              <select
                value={points}
                disabled={spinning}
                onChange={(e) => setPoints(Number(e.target.value))}
              >
                {[1, 2, 5, 10, 20].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "point" : "points"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Countdown timer
              <select
                value={timerEnabled ? duration : 0}
                disabled={locked}
                onChange={(e) => {
                  const value = Number(e.target.value);

                  setTimerEnabled(value > 0);
                  setTimerRunning(false);

                  if (value > 0) {
                    setDuration(value);
                    setRemaining(value);
                    remainingMs.current = value * 1000;
                  }
                }}
              >
                <option value={0}>No timer</option>

                {[10, 15, 20, 30, 45, 60, 90].map((n) => (
                  <option key={n} value={n}>
                    {n} seconds
                  </option>
                ))}
              </select>
            </label>

            <div className="qa-attendance-control">
              <small>Attendance</small>

              <button
                disabled={locked}
                aria-expanded={showAttendance}
                onClick={() => setShowAttendance((old) => !old)}
              >
                <Icon name="users" size={18} />
                {absent.length} absent
                <Icon name="chevron" size={16} />
              </button>
            </div>
          </div>

          {showAttendance && (
            <div className="qa-attendance">
              <div className="qa-section-heading">
                <h3>Class attendance</h3>

                <button disabled={locked} onClick={() => setAbsent([])}>
                  All present
                </button>
              </div>

              {pupils.map((p) => (
                <div className="qa-attendance-row" key={p.id}>
                  <div className="qa-small-avatar">{initials(p.name)}</div>

                  <strong>{p.name}</strong>

                  <button
                    disabled={locked}
                    className={
                      absent.includes(p.id)
                        ? "qa-absent-button"
                        : "qa-present-button"
                    }
                    aria-label={`Mark ${p.name} ${
                      absent.includes(p.id) ? "present" : "absent"
                    }`}
                    onClick={() => toggleAbsent(p.id)}
                  >
                    {absent.includes(p.id) ? "Absent" : "Present"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STATISTICS */}

      <div className="qa-stats">
        {statistics.map((stat) => (
          <div className={`qa-stat qa-${stat.colour}`} key={stat.label}>
            <div className="qa-stat-icon">
              <Icon name={stat.icon} size={23} />
            </div>

            <div>
              <strong>{stat.value}</strong>
              <small>{stat.label}</small>
            </div>
          </div>
        ))}
      </div>

      {/* MAIN GAME STAGE */}

      <section className="qa-stage">
        <div className="qa-stage-top">
          <div className="qa-stage-round">
            <Icon name="trophy" size={18} />
            Round {round}
          </div>

          <div className="qa-stage-mode">
            <span />
            {fairMode ? "Fair rotation" : "Random selection"}
          </div>
        </div>

        <div className="qa-stage-grid">
          {/* WHEEL */}

          <div className="qa-wheel-column">
            <div className="qa-wheel-light">
              <div className="qa-wheel-frame">
                <div
                  className={
                    "qa-pointer " + (spinning ? "qa-pointer-moving" : "")
                  }
                />

                <div
                  className="qa-wheel"
                  role="img"
                  aria-label={`Pupil selection wheel containing ${wheelPupils.length} available pupils`}
                  style={{
                    background: wheelBackground,
                    transform: `rotate(${rotation}deg)`,
                  }}
                >
                  {wheelPupils.map((p, i) => (
                    <div
                      key={p.id}
                      className="qa-wheel-label"
                      title={p.name}
                      style={{
                        transform: `rotate(${(i + 0.5) * angle - 90}deg)`,
                        fontSize:
                          wheelPupils.length > 32
                            ? "9px"
                            : wheelPupils.length > 18
                            ? "11px"
                            : "13px",
                      }}
                    >
                      {labelForWheel(p)}
                    </div>
                  ))}
                </div>

                <div className="qa-wheel-hub">
                  <Icon name="star" size={32} />
                </div>
              </div>
            </div>

            <div className="qa-wheel-caption">
              <span>{eligible.length} available</span>

              <span className="qa-caption-dot" />

              <span>{absent.length} absent</span>
            </div>
          </div>

          {/* CHALLENGE AREA */}

          <div className="qa-challenge">
            {selected ? (
              <div className="qa-selected">
                <div className="qa-selected-avatar">
                  {initials(selected.name)}
                </div>

                <small>YOUR TURN</small>

                <h2 aria-live="polite">{selected.name}</h2>

                <div className="qa-points-available">
                  <Icon name="star" size={18} />
                  {points} points available
                </div>

                {timerEnabled && (
                  <div className="qa-timer">
                    <div
                      className={
                        "qa-timer-ring " +
                        (remaining <= 5 ? "qa-timer-urgent" : "")
                      }
                      style={{
                        background: `conic-gradient(
                          ${remaining <= 5 ? "#fb7185" : "#f5d477"} ${
                          (remaining / duration) * 360
                        }deg,
                          #ffffff20 0deg
                        )`,
                      }}
                    >
                      <div className="qa-timer-inner">
                        <strong>{remaining}</strong>
                        <small>seconds</small>
                      </div>
                    </div>

                    <div className="qa-timer-controls">
                      <button
                        disabled={remaining === 0}
                        onClick={timerRunning ? pauseTimer : startTimer}
                      >
                        <Icon
                          name={timerRunning ? "pause" : "play"}
                          size={16}
                        />

                        {timerRunning ? "Pause" : "Start"}
                      </button>

                      <button
                        aria-label="Reset countdown timer"
                        title="Reset countdown"
                        onClick={resetTimer}
                      >
                        <Icon name="refresh" size={17} />
                      </button>
                    </div>

                    {remaining === 0 && (
                      <div className="qa-time-up">Time is up!</div>
                    )}
                  </div>
                )}

                <p className="qa-teacher-instruction">
                  Ask your question, then evaluate the answer.
                </p>

                <div className="qa-answer-grid">
                  <button
                    className="qa-correct-answer"
                    onClick={() => evaluate("correct")}
                  >
                    <Icon name="check" size={32} />
                    <strong>Correct</strong>
                    <small>+{points} points</small>
                  </button>

                  <button
                    className="qa-incorrect-answer"
                    onClick={() => evaluate("incorrect")}
                  >
                    <Icon name="cross" size={32} />
                    <strong>Incorrect</strong>
                    <small>0 points</small>
                  </button>
                </div>

                <button className="qa-skip" onClick={() => evaluate("skip")}>
                  Skip turn
                  <Icon name="arrow" size={17} />
                </button>
              </div>
            ) : (
              <div className="qa-ready">
                <div className="qa-challenge-symbol">
                  <Icon name={roundComplete ? "trophy" : "target"} size={48} />
                </div>

                <h2>
                  {spinning
                    ? "Who's next?"
                    : roundComplete
                    ? "Round complete!"
                    : "Ready to play?"}
                </h2>

                <p>
                  {spinning
                    ? "Selecting a pupil..."
                    : !present.length
                    ? "No present pupils. Check attendance."
                    : roundComplete
                    ? "Every present pupil has had a turn."
                    : "Spin the wheel to choose the next pupil."}
                </p>

                {roundComplete ? (
                  <button className="qa-spin-button" onClick={newRound}>
                    <Icon name="refresh" size={22} />
                    Start next round
                  </button>
                ) : (
                  <button
                    className={
                      "qa-spin-button " + (spinning ? "qa-is-spinning" : "")
                    }
                    disabled={locked || !eligible.length}
                    onClick={spin}
                  >
                    <Icon name="refresh" size={23} />

                    {spinning ? "Spinning..." : "Spin the wheel"}
                  </button>
                )}

                {!roundComplete && (
                  <div className="qa-reward-text">
                    <Icon name="star" size={17} />
                    {points} points per correct answer
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ROUND PROGRESS */}

        <div className="qa-stage-bottom">
          <div className="qa-progress-label">
            <span>Round participation</span>

            <strong>
              {completed}/{present.length} pupils · {progress}%
            </strong>
          </div>

          <div
            className="qa-progress"
            role="progressbar"
            aria-label="Round participation"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>

      {/* FEEDBACK */}

      {message && (
        <div
          className={"qa-feedback " + (celebrate ? "qa-success" : "")}
          role="status"
        >
          <div className="qa-feedback-icon">
            <Icon name={celebrate ? "star" : "check"} />
          </div>

          <strong>{message}</strong>

          <button
            title="Dismiss message"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <Icon name="cross" size={17} />
          </button>
        </div>
      )}

      {/* COMPETITION ACTIONS */}

      <div className="qa-management">
        <button
          disabled={locked || results.length <= roundStart}
          onClick={undoLast}
        >
          <Icon name="undo" size={18} />
          Undo result
        </button>

        {!roundComplete && (
          <button disabled={locked} onClick={newRound}>
            <Icon name="refresh" size={18} />
            New round
          </button>
        )}

        <button
          className="qa-reset-button"
          disabled={spinning}
          onClick={resetGame}
        >
          <Icon name="trash" size={17} />
          Reset competition
        </button>
      </div>

      {/* LIVE LEADERBOARD */}

      <section className="qa-panel qa-leaderboard">
        <div className="qa-section-heading">
          <div className="qa-section-title">
            <div className="qa-section-icon qa-gold-icon">
              <Icon name="trophy" size={24} />
            </div>

            <div>
              <h2>Live leaderboard</h2>
              <p>{results.length} recorded turns</p>
            </div>
          </div>
        </div>

        {!leaderboard.length && (
          <div className="qa-empty">No pupils available.</div>
        )}

        {leaderboard.map((p) => {
          const score = scores.get(p.id) || 0;

          const rank =
            1 +
            leaderboard.filter((other) => (scores.get(other.id) || 0) > score)
              .length;

          const pupilResults = results.filter((r) => r.pupilId === p.id);

          const correct = pupilResults.filter(
            (r) => r.outcome === "correct"
          ).length;

          const medalClass = score > 0 && rank <= 3 ? `qa-medal-${rank}` : "";

          return (
            <div
              className={
                "qa-score-row " +
                (score > 0 && rank === 1 ? "qa-first-place" : "")
              }
              key={p.id}
            >
              <div className={`qa-rank ${medalClass}`}>
                {score > 0 && rank <= 3 ? (
                  <Icon name={rank === 1 ? "trophy" : "star"} size={18} />
                ) : (
                  rank
                )}
              </div>

              <div
                className="qa-leader-avatar"
                style={{
                  background: `${
                    COLORS[
                      pupils.findIndex((x) => x.id === p.id) % COLORS.length
                    ]
                  }`,
                }}
              >
                {initials(p.name)}
              </div>

              <div className="qa-pupil-info">
                <strong>{p.name}</strong>

                <small>
                  {absent.includes(p.id) ? "Absent · " : ""}
                  {correct} correct · {pupilResults.length} turns
                </small>
              </div>

              <div className="qa-score-value">
                <strong>{score}</strong>
                <small>pts</small>
              </div>
            </div>
          );
        })}
      </section>

      {/* COLLAPSIBLE HISTORY */}

      <section className="qa-panel qa-history">
        <button
          className="qa-history-toggle"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((old) => !old)}
        >
          <div className="qa-section-icon qa-blue-icon">
            <Icon name="history" size={23} />
          </div>

          <div className="qa-history-heading">
            <strong>Competition history</strong>
            <small>
              {results.length} turns · {skippedCount} skipped
            </small>
          </div>

          <span className={showHistory ? "qa-chevron-open" : ""}>
            <Icon name="chevron" size={21} />
          </span>
        </button>

        {showHistory && (
          <div className="qa-history-list">
            {!results.length && (
              <div className="qa-empty">No recorded turns yet.</div>
            )}

            {[...results].reverse().map((r, i) => (
              <div className="qa-history-row" key={results.length - i}>
                <div className={`qa-history-icon qa-outcome-${r.outcome}`}>
                  <Icon
                    name={
                      r.outcome === "correct"
                        ? "check"
                        : r.outcome === "incorrect"
                        ? "cross"
                        : "arrow"
                    }
                    size={19}
                  />
                </div>

                <div className="qa-pupil-info">
                  <strong>{r.name}</strong>

                  <small>
                    {r.outcome === "correct"
                      ? "Correct answer"
                      : r.outcome === "incorrect"
                      ? "Incorrect answer"
                      : "Skipped turn"}
                  </small>
                </div>

                <strong className="qa-history-points">+{r.points} pts</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="qa-note">
        <Icon name="target" size={15} />
        Quiz points are temporary and separate from official assessment marks.
        Leaving this page clears the competition.
      </div>

      {/* SILENT CELEBRATION ANIMATION */}

      {celebrate && (
        <div className="qa-confetti" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 17.3) % 100}%`,
                background: COLORS[i % COLORS.length],
                animationDelay: `${(i % 12) * 0.045}s`,
                animationDuration: `${1.5 + (i % 5) * 0.15}s`,
                width: i % 3 === 0 ? "10px" : "7px",
                height: i % 3 === 0 ? "10px" : "15px",
                borderRadius: i % 3 === 0 ? "50%" : "2px",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ===========================================
// PREMIUM QUIZ ARENA DESIGN
// ===========================================

const quizCSS = `

.qa-container {
  color: #24364f;
  min-width: 0;
}

.qa-container * {
  box-sizing: border-box;
}

.qa-container button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #e0e7ef;
  background: #f1f5fa;
  color: #344e72;
  border-radius: 11px;
  padding: 11px 15px;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: background .2s, box-shadow .2s, transform .2s;
}

.qa-container button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.qa-container button:focus-visible,
.qa-container select:focus-visible {
  outline: 3px solid #8fb9f0;
  outline-offset: 3px;
}

.qa-container h1,
.qa-container h2,
.qa-container h3,
.qa-container p {
  margin: 0;
}

.qa-page-heading,
.qa-section-heading,
.qa-page-title,
.qa-section-title {
  display: flex;
  align-items: center;
  gap: 13px;
}

.qa-page-heading {
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.qa-title-icon {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 17px;
  color: #976619;
  background: linear-gradient(145deg, #ffebbd, #fff7e4);
  border: 1px solid #f0d496;
}

.qa-page-title h1 {
  color: #192b45;
  font-size: 28px;
  letter-spacing: -.8px;
  margin-bottom: 5px;
}

.qa-page-title p {
  font-size: 13px;
  color: #708096;
}

.qa-container .qa-settings-toggle {
  background: white;
}

.qa-panel {
  background: white;
  border: 1px solid #e1e7ef;
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 18px;
  box-shadow: 0 4px 20px #192b4505;
}

/* SETTINGS */

.qa-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0,1fr));
  gap: 16px;
}

.qa-settings-grid label,
.qa-attendance-control {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
  font-weight: 650;
  color: #65758b;
}

.qa-settings-grid select {
  width: 100%;
  margin: 0;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid #dce4ef;
  background: #f8fafc;
  color: #273d5d;
  font-size: 14px;
}

.qa-attendance-control button {
  justify-content: space-between;
  min-height: 44px;
}

.qa-attendance {
  margin-top: 20px;
  border: 1px solid #e2e9f1;
  border-radius: 13px;
  padding: 14px;
  max-height: 360px;
  overflow-y: auto;
}

.qa-section-heading {
  justify-content: space-between;
  margin-bottom: 17px;
}

.qa-attendance-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #eef1f5;
}

.qa-small-avatar {
  width: 33px;
  height: 33px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #e9effb;
  color: #4166a5;
  font-size: 11px;
  font-weight: 800;
  border-radius: 10px;
}

.qa-attendance-row strong {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 13px;
}

.qa-container .qa-present-button {
  background: #e6f6ed;
  color: #237b51;
  border-color: #d0ebda;
  min-width: 78px;
}

.qa-container .qa-absent-button {
  background: #fcebed;
  color: #ab4857;
  border-color: #f2d9dd;
  min-width: 78px;
}

/* COLOURFUL STATISTICS */

.qa-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: 12px;
  margin-bottom: 22px;
}

.qa-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 17px 12px;
  border: 1px solid #e1e7ef;
  border-radius: 16px;
  min-width: 0;
  background: white;
}

.qa-stat-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  flex-shrink: 0;
}

.qa-stat strong {
  display: block;
  font-size: 26px;
  line-height: 1.1;
  margin-bottom: 5px;
  font-variant-numeric: tabular-nums;
}

.qa-stat small {
  display: block;
  font-size: 11px;
  line-height: 1.5;
  color: #708096;
}

.qa-blue .qa-stat-icon {
  color: #4169bc;
  background: #e7edff;
}

.qa-blue strong {
  color: #4169bc;
}

.qa-green .qa-stat-icon {
  color: #278b64;
  background: #e2f5eb;
}

.qa-green strong {
  color: #278b64;
}

.qa-rose .qa-stat-icon {
  color: #c45b70;
  background: #fce9ee;
}

.qa-rose strong {
  color: #c45b70;
}

.qa-gold .qa-stat-icon {
  color: #a9751d;
  background: #fff2d8;
}

.qa-gold strong {
  color: #a9751d;
}

/* GAME SHOW STAGE */

.qa-stage {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 25px;
  background:
    radial-gradient(ellipse at 20% 35%, #354674 0%, transparent 52%),
    radial-gradient(ellipse at 85% 20%, #3b356b 0%, transparent 50%),
    linear-gradient(145deg, #111c35, #18203d);
  border: 1px solid #303e60;
  border-radius: 25px;
  color: white;
  box-shadow: 0 12px 30px #14244220;
  margin-bottom: 18px;
}

.qa-stage-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.qa-stage-round {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: #ffe5a1;
  font-weight: 700;
  background: #ffdf9014;
  border: 1px solid #ffdf9033;
  border-radius: 9px;
  padding: 9px 13px;
  font-size: 13px;
}

.qa-stage-mode {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #c0cce1;
  font-size: 12px;
  font-weight: 600;
}

.qa-stage-mode > span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6ee7b7;
  box-shadow: 0 0 10px #6ee7b766;
}

.qa-stage-grid {
  display: grid;
  grid-template-columns: minmax(0,1.15fr) minmax(0,1fr);
  align-items: center;
  gap: 28px;
  margin: 34px 0 25px;
}

.qa-wheel-column {
  min-width: 0;
}

.qa-wheel-light {
  max-width: 435px;
  margin: auto;
  padding: 14px;
  background: radial-gradient(
    circle,
    #b5c7ff33 0%,
    #b5c7ff0b 65%,
    transparent 72%
  );
  border-radius: 50%;
}

.qa-wheel-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #f4d280;
  padding: 8px;
  box-shadow:
    0 0 0 4px #e0b75b25,
    0 0 32px #e0b75b28,
    0 13px 30px #0005;
}

.qa-wheel {
  position: absolute;
  inset: 8px;
  border: 3px solid #fff4d7;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: inset 0 0 28px #0003;
  transition: transform 4.2s cubic-bezier(.10,.65,.07,1);
}

.qa-wheel-label {
  position: absolute;
  left: 50%;
  top: 50%;
  margin-top: -.6em;
  height: 1.2em;
  width: 47%;
  padding-left: 22%;
  padding-right: 6px;
  transform-origin: left center;
  text-align: right;
  font-weight: 750;
  line-height: 1.2;
  color: white;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 4px #0007;
}

.qa-pointer {
  position: absolute;
  z-index: 5;
  top: -16px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 18px solid transparent;
  border-right: 18px solid transparent;
  border-top: 37px solid #ffdf8c;
  filter: drop-shadow(0 3px 2px #0007);
  transform-origin: center top;
}

.qa-pointer-moving {
  animation: qa-pointer-tick .13s ease-in-out infinite alternate;
}

@keyframes qa-pointer-tick {
  from {
    transform: translateX(-50%) rotate(-9deg);
  }

  to {
    transform: translateX(-50%) rotate(9deg);
  }
}

.qa-wheel-hub {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 19%;
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, #fff7d0, #dfb65c);
  color: #78511e;
  border: 4px solid #fff7dc;
  box-shadow: 0 5px 15px #0004;
}

.qa-wheel-caption {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #bcc8df;
  font-size: 12px;
  margin-top: 8px;
}

.qa-caption-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #7787a4;
}

/* SELECTED PUPIL AND CHALLENGE */

.qa-challenge {
  text-align: center;
  min-width: 0;
}

.qa-challenge-symbol {
  width: 92px;
  height: 92px;
  display: grid;
  place-items: center;
  border-radius: 28px;
  margin: 0 auto 22px;
  color: #ffe4a6;
  background: linear-gradient(145deg, #ffe4a623, #ffe4a609);
  border: 1px solid #ffe4a645;
  box-shadow: 0 0 35px #ffe4a60d;
}

.qa-ready h2,
.qa-selected h2 {
  color: white;
  font-size: clamp(25px, 3.4vw, 40px);
  letter-spacing: -.8px;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.qa-ready p {
  color: #c0cbe0;
  font-size: 14px;
  line-height: 1.65;
  margin: 14px auto 22px;
  max-width: 290px;
}

.qa-container .qa-spin-button {
  width: 100%;
  min-height: 60px;
  border: 1px solid #ffedb9;
  border-radius: 14px;
  background: linear-gradient(135deg, #ffeab2, #f3bc52);
  color: #4d3714;
  font-size: 17px;
  font-weight: 800;
  box-shadow: 0 5px 0 #b77c24, 0 12px 25px #0003;
}

.qa-container .qa-spin-button:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 7px 0 #b77c24, 0 12px 25px #0004;
}

.qa-is-spinning svg {
  animation: qa-rotate 1s linear infinite;
}

@keyframes qa-rotate {
  to {
    transform: rotate(360deg);
  }
}

.qa-reward-text,
.qa-points-available {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: #f4d589;
  margin: 20px 0 0;
}

.qa-selected {
  animation: qa-selected-appear .45s ease-out;
}

@keyframes qa-selected-appear {
  from {
    transform: translateY(12px) scale(.96);
    opacity: 0;
  }

  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

.qa-selected-avatar {
  width: 76px;
  height: 76px;
  margin: 0 auto 15px;
  display: grid;
  place-items: center;
  color: #192b45;
  background: linear-gradient(145deg, #fff3c6, #eac469);
  border-radius: 24px;
  font-size: 27px;
  font-weight: 800;
  border: 3px solid #fff1c5;
  box-shadow: 0 0 25px #f4d58933;
}

.qa-selected > small {
  display: block;
  color: #ffe09a;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 10px;
}

.qa-points-available {
  display: inline-flex;
  padding: 8px 15px;
  margin: 14px 0;
  background: #f4d58912;
  border: 1px solid #f4d58930;
  border-radius: 25px;
  font-weight: 700;
}

.qa-teacher-instruction {
  color: #bccae0;
  font-size: 12px;
  line-height: 1.65;
  margin: 14px 0 !important;
}

.qa-answer-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.qa-answer-grid button {
  flex-direction: column;
  min-height: 120px;
  gap: 7px;
  border-radius: 15px;
}

.qa-answer-grid button strong {
  font-size: 17px;
}

.qa-answer-grid button small {
  color: inherit;
  font-weight: 500;
  font-size: 11px;
}

.qa-container .qa-correct-answer {
  background: linear-gradient(145deg, #187b53, #25a879);
  color: white;
  border-color: #79d9b36b;
}

.qa-container .qa-incorrect-answer {
  background: linear-gradient(145deg, #b54056, #db6071);
  color: white;
  border-color: #ff9aab6b;
}

.qa-container .qa-skip {
  margin-top: 10px;
  width: 100%;
  background: #ffffff0a;
  color: #d1daec;
  border: 1px solid #ffffff20;
}

/* COUNTDOWN TIMER */

.qa-timer {
  margin: 12px 0;
}

.qa-timer-ring {
  width: 116px;
  height: 116px;
  padding: 6px;
  border-radius: 50%;
  margin: auto;
}

.qa-timer-inner {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #1b2948;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}

.qa-timer-inner strong {
  color: #ffe8ae;
  font-size: 37px;
  font-variant-numeric: tabular-nums;
}

.qa-timer-inner small {
  color: #b9c7df;
  font-size: 10px;
}

.qa-timer-urgent strong {
  color: #fb8b9c;
}

.qa-timer-controls {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin: 12px 0;
}

.qa-timer-controls button {
  background: #ffffff12;
  border-color: #ffffff25;
  color: white;
  padding: 9px 15px;
}

.qa-time-up {
  color: #ff9cae;
  font-weight: 700;
}

/* PARTICIPATION PROGRESS */

.qa-stage-bottom {
  padding-top: 18px;
  border-top: 1px solid #ffffff17;
}

.qa-progress-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: #c3cde1;
  margin-bottom: 10px;
}

.qa-progress-label strong {
  color: #f5dda0;
}

.qa-progress {
  height: 8px;
  background: #ffffff17;
  border-radius: 20px;
  overflow: hidden;
}

.qa-progress > div {
  height: 100%;
  background: linear-gradient(90deg, #a4c6ff, #64d8ab);
  border-radius: 20px;
  transition: width .3s;
}

/* FEEDBACK AND MANAGEMENT */

.qa-feedback {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 15px;
  background: #eaf0fd;
  border: 1px solid #dbe5f7;
  color: #3b5b8e;
  border-radius: 13px;
  margin-bottom: 17px;
  font-size: 13px;
  line-height: 1.5;
}

.qa-feedback strong {
  flex: 1;
}

.qa-feedback-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  background: #dfe8fa;
  border-radius: 10px;
  flex-shrink: 0;
}

.qa-feedback button {
  border: 0;
  background: transparent;
  padding: 6px;
}

.qa-success {
  background: #e5f6ec;
  border-color: #c4e8d3;
  color: #267b52;
}

.qa-success .qa-feedback-icon {
  background: #ccebd9;
}

.qa-management {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin: 16px 0 22px;
}

.qa-management button {
  background: white;
}

.qa-container .qa-reset-button {
  margin-left: auto;
  color: #b45160;
  background: #fff5f6;
  border-color: #f2dce0;
}

/* LEADERBOARD */

.qa-section-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 13px;
}

.qa-gold-icon {
  background: #fff1d4;
  color: #ad7921;
}

.qa-blue-icon {
  background: #e9effb;
  color: #4267ad;
}

.qa-section-title h2 {
  font-size: 18px;
  color: #24364f;
  margin-bottom: 5px;
}

.qa-section-title p {
  font-size: 11px;
  color: #8491a4;
}

.qa-score-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 10px;
  border-bottom: 1px solid #edf1f5;
  min-height: 68px;
}

.qa-score-row:last-child {
  border-bottom: none;
}

.qa-first-place {
  background: linear-gradient(100deg, #fff5db, #fffdf8);
  border: 1px solid #f2e3bc;
  border-radius: 13px;
  margin-bottom: 5px;
}

.qa-rank {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  color: #6c7d96;
  border-radius: 50%;
  background: #edf1f7;
  font-size: 12px;
  font-weight: 800;
}

.qa-medal-1 {
  color: #8c5d0f;
  background: linear-gradient(145deg, #ffe9a2, #e6b852);
  border: 1px solid #e1b457;
}

.qa-medal-2 {
  color: #596577;
  background: linear-gradient(145deg, #f1f5f9, #bdcbd9);
  border: 1px solid #c8d1dc;
}

.qa-medal-3 {
  color: #89532c;
  background: linear-gradient(145deg, #f5d5b8, #d39a68);
  border: 1px solid #d7ae89;
}

.qa-leader-avatar {
  width: 39px;
  height: 39px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 750;
}

.qa-pupil-info {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.qa-pupil-info strong {
  display: block;
  color: #2d405e;
  font-size: 13px;
}

.qa-pupil-info small {
  display: block;
  color: #8491a3;
  font-size: 11px;
  margin-top: 5px;
  line-height: 1.5;
}

.qa-score-value {
  display: flex;
  align-items: baseline;
  gap: 5px;
  color: #288761;
  flex-shrink: 0;
}

.qa-score-value strong {
  font-size: 24px;
  font-variant-numeric: tabular-nums;
}

.qa-score-value small {
  font-size: 10px;
  color: #8491a3;
}

/* COMPETITION HISTORY */

.qa-container .qa-history-toggle {
  width: 100%;
  background: transparent;
  border: 0;
  padding: 0;
  text-align: left;
  justify-content: flex-start;
  gap: 13px;
}

.qa-history-heading {
  flex: 1;
}

.qa-history-heading strong {
  display: block;
  font-size: 17px;
  color: #24364f;
  margin-bottom: 6px;
}

.qa-history-heading small {
  display: block;
  font-size: 11px;
  color: #8491a3;
  font-weight: 400;
}

.qa-chevron-open {
  transform: rotate(180deg);
}

.qa-history-list {
  margin-top: 20px;
  max-height: 450px;
  overflow-y: auto;
}

.qa-history-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 5px;
  border-top: 1px solid #edf1f5;
}

.qa-history-icon {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
}

.qa-outcome-correct {
  background: #e2f5ea;
  color: #288761;
}

.qa-outcome-incorrect {
  background: #fce9ed;
  color: #b95164;
}

.qa-outcome-skip {
  background: #edf1f6;
  color: #74829b;
}

.qa-history-points {
  font-size: 12px;
  color: #516786;
}

.qa-empty {
  border: 1px dashed #dce3ed;
  background: #f8fafc;
  padding: 22px;
  text-align: center;
  border-radius: 12px;
  color: #8592a5;
  font-size: 13px;
}

.qa-note {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 7px;
  color: #7f8da2;
  font-size: 11px;
  line-height: 1.7;
  padding: 8px;
}

.qa-note svg {
  flex-shrink: 0;
  margin-top: 2px;
}

/* CELEBRATION */

.qa-confetti {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  pointer-events: none;
}

.qa-confetti span {
  position: absolute;
  top: -25px;
  animation: qa-confetti-fall 2s ease-in forwards;
}

@keyframes qa-confetti-fall {
  0% {
    transform: translateY(-20px) rotate(0);
    opacity: 1;
  }

  85% {
    opacity: 1;
  }

  100% {
    transform: translateY(110vh) rotate(720deg);
    opacity: 0;
  }
}

/* TABLET DESIGN */

@media (max-width: 950px) {
  .qa-stat {
    gap: 8px;
    padding: 13px 9px;
  }

  .qa-stat-icon {
    width: 36px;
    height: 36px;
  }

  .qa-stat strong {
    font-size: 23px;
  }

  .qa-stage {
    padding: 20px;
  }

  .qa-stage-grid {
    gap: 18px;
  }
}

@media (max-width: 700px) {
  .qa-stats {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }

  .qa-stage-grid {
    grid-template-columns: 1fr;
    gap: 25px;
    margin-top: 27px;
  }

  .qa-wheel-light {
    max-width: 370px;
  }

  .qa-challenge {
    max-width: 460px;
    width: 100%;
    margin: auto;
  }

  .qa-challenge-symbol {
    width: 66px;
    height: 66px;
    border-radius: 19px;
    margin-bottom: 15px;
  }

  .qa-challenge-symbol svg {
    width: 32px;
    height: 32px;
  }
}

/* MOBILE DESIGN */

@media (max-width: 480px) {
  .qa-page-title h1 {
    font-size: 24px;
  }

  .qa-title-icon {
    width: 46px;
    height: 46px;
    border-radius: 14px;
  }

  .qa-page-heading {
    margin-bottom: 15px;
    gap: 13px;
  }

  .qa-container .qa-settings-toggle {
    font-size: 11px;
    padding: 9px 12px;
  }

  .qa-stat {
    padding: 13px 8px;
  }

  .qa-stat small {
    font-size: 10px;
  }

  .qa-stats {
    gap: 8px;
    margin-bottom: 15px;
  }

  .qa-stat strong {
    font-size: 23px;
  }

  .qa-stage {
    padding: 16px;
    border-radius: 20px;
  }

  .qa-wheel-light {
    padding: 9px;
  }

  .qa-wheel-frame {
    padding: 6px;
  }

  .qa-wheel {
    inset: 6px;
  }

  .qa-wheel-label {
    padding-left: 14%;
    padding-right: 4px;
    font-size: 10px !important;
  }

  .qa-wheel-hub svg {
    width: 24px;
    height: 24px;
  }

  .qa-stage-round {
    padding: 7px 10px;
  }

  .qa-stage-mode {
    font-size: 10px;
  }

  .qa-answer-grid button {
    min-height: 105px;
  }

  .qa-panel {
    padding: 15px;
    border-radius: 16px;
  }

  .qa-settings-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .qa-management {
    gap: 7px;
  }

  .qa-management button {
    flex: 1 1 auto;
    font-size: 11px;
    padding: 10px 8px;
  }

  .qa-container .qa-reset-button {
    margin-left: 0;
  }

  .qa-score-row {
    gap: 8px;
    padding: 12px 5px;
  }

  .qa-rank {
    width: 27px;
    height: 27px;
  }

  .qa-leader-avatar {
    width: 33px;
    height: 33px;
    border-radius: 10px;
    font-size: 10px;
  }

  .qa-score-value strong {
    font-size: 20px;
  }

  .qa-pupil-info strong {
    font-size: 12px;
  }

  .qa-pupil-info small {
    font-size: 10px;
  }

  .qa-note {
    font-size: 10px;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .qa-wheel,
  .qa-container button,
  .qa-progress > div {
    transition: none;
  }

  .qa-pointer-moving,
  .qa-selected,
  .qa-is-spinning svg {
    animation: none;
  }

  .qa-confetti {
    display: none;
  }
}

`;
