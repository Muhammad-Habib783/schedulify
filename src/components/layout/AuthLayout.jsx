import { useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import { ArrowLeft, Cpu, Eye, EyeOff, Lock } from "lucide-react";

import ThemeToggle from "../common/ThemeToggle";

import { IDLE, getAlgorithm, runAlgorithm } from "../../data/algorithms";

import { SAMPLE_PROCESSES } from "../../data/sampleData";

import "../../styles/auth.css";


const STATS = [
    { value: "8+", label: "Algorithms" },
    { value: "5", label: "Metrics" },
    { value: "Live", label: "Gantt Charts" }
];


/* =========================================================
   FORM FIELDS (shared by login and signup)
   Error messages sit on the label row, so showing one never
   changes the height of the form.
========================================================= */

export function Field({ id, label, icon: Icon, error, ...inputProps }) {
    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>

            <div className={error ? "field-box has-error" : "field-box"}>
                <Icon size={18} className="field-icon" />

                <input
                    id={id}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={error ? `${id}-error` : undefined}
                    {...inputProps}
                />
            </div>

            {error && (
                <p className="field-error" id={`${id}-error`} role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}


export function PasswordField({ id, label, error, ...inputProps }) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>

            <div className={error ? "field-box has-error" : "field-box"}>
                <Lock size={18} className="field-icon" />

                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={error ? `${id}-error` : undefined}
                    {...inputProps}
                />

                <button
                    type="button"
                    className="field-toggle"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Hide password" : "Show password"}
                >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>

            {error && (
                <p className="field-error" id={`${id}-error`} role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}


/* =========================================================
   SIDE ARTWORK (drawn in code, so nothing can fail to load)
   Colours come from the theme variables.
   "queue":   processes waiting, the CPU, and a Gantt strip (login)
   "compare": the same workload under three algorithms, with
              blocks sliding in, a sweeping playhead and waiting
              time bars (signup)
========================================================= */

const QUEUE = ["P1", "P2", "P3", "P4"];

const GANTT = [
    { id: "P1", length: 5 },
    { id: "P2", length: 3 },
    { id: "P3", length: 4 },
    { id: "P4", length: 2 }
];


function QueueArt() {
    let cursor = 20;

    const total = GANTT.reduce((sum, slice) => sum + slice.length, 0);
    const unit = 360 / total;

    return (
        <svg
            viewBox="0 0 400 300"
            role="img"
            aria-label="Processes in a queue feeding the CPU, producing a Gantt chart"
        >

            <text x="20" y="18" className="art-caption">Ready queue</text>

            {QUEUE.map((id, index) => {
                const y = 28 + index * 46;

                return (
                    <g key={id}>
                        <path
                            d={`M92 ${y + 18} C 130 ${y + 18}, 140 130, 166 130`}
                            className="art-line art-flow"
                        />
                        <rect x="20" y={y} width="72" height="36" rx="10" className="art-box" />
                        <text x="56" y={y + 22} textAnchor="middle" className="art-text">
                            {id}
                        </text>
                    </g>
                );
            })}

            {/* CPU */}

            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <line x1={186 + i * 20} y1="82" x2={186 + i * 20} y2="94" className="art-line" />
                    <line x1={186 + i * 20} y1="166" x2={186 + i * 20} y2="178" className="art-line" />
                </g>
            ))}

            <rect x="166" y="94" width="84" height="72" rx="14" className="art-box-strong" />
            <rect x="182" y="108" width="52" height="44" rx="8" className="art-box" />
            <text x="208" y="134" textAnchor="middle" className="art-text">CPU</text>

            {/* time quantum dial */}

            <path d="M250 130 C 272 130, 268 90, 290 90" className="art-line art-flow" />
            <circle cx="324" cy="90" r="34" className="art-box" />
            <line x1="324" y1="90" x2="324" y2="66" className="art-hand" />
            <line x1="324" y1="90" x2="342" y2="100" className="art-hand" />
            <circle cx="324" cy="90" r="2.5" className="art-dot" />
            <text x="324" y="142" textAnchor="middle" className="art-caption">Quantum</text>

            {/* Gantt */}

            <text x="20" y="214" className="art-caption">Gantt chart</text>

            {GANTT.map((slice, index) => {
                const x = cursor;
                const width = slice.length * unit - 2;

                cursor += slice.length * unit;

                return (
                    <g key={slice.id}>
                        <rect
                            x={x}
                            y="224"
                            width={width}
                            height="30"
                            rx="6"
                            style={{ fill: `var(--g${index + 1})` }}
                        />
                        <text
                            x={x + width / 2}
                            y="243"
                            textAnchor="middle"
                            className="art-text art-ink"
                        >
                            {slice.id}
                        </text>
                    </g>
                );
            })}

        </svg>
    );
}


/* The compare scene reads real engine results, so its bars are computed */

const COMPARE_ROWS = ["fcfs", "sjf", "rr"].map((key) => ({
    key,
    short: key === "rr" ? "RR" : getAlgorithm(key).short,
    result: runAlgorithm(key, SAMPLE_PROCESSES, 2)
}));

const COMPARE_TOTAL = Math.max(
    ...COMPARE_ROWS.map((row) => row.result.totalTime)
);

const COMPARE_MAX_WAIT = Math.max(
    ...COMPARE_ROWS.map((row) => row.result.avgWaiting)
);

const COMPARE_BEST = Math.min(
    ...COMPARE_ROWS.map((row) => row.result.avgWaiting)
);

const COMPARE_WINNER = COMPARE_ROWS.find(
    (row) => Math.abs(row.result.avgWaiting - COMPARE_BEST) < 1e-9
).short;

const GANTT_X = 70;
const GANTT_W = 226;
const ROW_Y = [46, 112, 178];
const ROW_H = 32;


function CompareArt() {
    const unit = GANTT_W / COMPARE_TOTAL;

    return (
        <svg
            viewBox="0 0 400 300"
            role="img"
            aria-label={`The same four processes scheduled by FCFS, SJF and Round Robin. ${COMPARE_WINNER} has the lowest average waiting time.`}
        >

            <text x="20" y="22" className="art-caption">Same workload, three algorithms</text>

            {COMPARE_ROWS.map((row, rowIndex) => {
                const y = ROW_Y[rowIndex];
                const wait = row.result.avgWaiting;
                const best = Math.abs(wait - COMPARE_BEST) < 1e-9;

                return (
                    <g key={row.key}>

                        <text x="20" y={y + 20} className="art-text art-muted">
                            {row.short}
                        </text>

                        <rect
                            x={GANTT_X}
                            y={y}
                            width={GANTT_W}
                            height={ROW_H}
                            rx="7"
                            className="art-track"
                        />

                        {row.result.timeline.map((slice, index) => {
                            const x = GANTT_X + slice.start * unit;
                            const width = (slice.end - slice.start) * unit - 2;
                            const delay = `${(rowIndex * 0.35 + index * 0.22).toFixed(2)}s`;

                            if (slice.id === IDLE) {
                                return (
                                    <rect
                                        key={`idle-${index}`}
                                        x={x}
                                        y={y}
                                        width={width}
                                        height={ROW_H}
                                        rx="6"
                                        className="art-idle"
                                    />
                                );
                            }

                            const order = SAMPLE_PROCESSES.findIndex(
                                (process) => process.id === slice.id
                            );

                            return (
                                <g
                                    key={`${slice.id}-${index}`}
                                    className="art-block"
                                    style={{ animationDelay: delay }}
                                >
                                    <rect
                                        x={x}
                                        y={y}
                                        width={width}
                                        height={ROW_H}
                                        rx="6"
                                        style={{
                                            fill: `var(--g${(Math.max(order, 0) % 6) + 1})`
                                        }}
                                    />

                                    {width > 14 && (
                                        <text
                                            x={x + width / 2}
                                            y={y + 20}
                                            textAnchor="middle"
                                            className="art-text art-ink"
                                        >
                                            {slice.id}
                                        </text>
                                    )}
                                </g>
                            );
                        })}

                        {/* waiting time */}

                        <text x="312" y={y + 12} className="art-text">
                            {wait.toFixed(2)}
                        </text>

                        <rect x="312" y={y + 20} width="68" height="6" rx="3" className="art-track" />

                        <rect
                            x="312"
                            y={y + 20}
                            width={Math.max((wait / COMPARE_MAX_WAIT) * 68, 4)}
                            height="6"
                            rx="3"
                            className={best ? "art-bar best art-block" : "art-bar art-block"}
                            style={{ animationDelay: `${(rowIndex * 0.35 + 1.1).toFixed(2)}s` }}
                        />

                    </g>
                );
            })}

            {/* playhead */}

            <line
                x1={GANTT_X}
                y1="34"
                x2={GANTT_X}
                y2="224"
                className="art-sweep"
            />

            <text x="312" y="34" className="art-caption">Avg wait</text>

            <line x1="20" y1="240" x2="380" y2="240" className="art-line" />

            <text x="20" y="266" className="art-caption">
                Lowest average wait
            </text>

            <text x="380" y="266" textAnchor="end" className="art-text">
                {COMPARE_WINNER} · {COMPARE_BEST.toFixed(2)}
            </text>

        </svg>
    );
}


/* =========================================================
   AUTH LAYOUT
   Fixed to the window height on desktop: nothing scrolls.
   backTo is a fixed route, so Go Back never depends on the
   browser history and cannot bounce between login and signup.
   The theme is the one shared setting (see ThemeContext).
========================================================= */

export default function AuthLayout({
    switchText,
    switchLabel,
    switchHref,
    backTo,
    art,
    quoteLight,
    quoteBold,
    children
}) {
    const navigate = useNavigate();

    const goBack = () => {
        navigate(backTo, { replace: true });
    };

    return (
        <div className="auth-page">

            {/* TOP BAR */}

            <header className="auth-topbar">
                <div className="auth-topbar-inner">

                    <Link to="/" className="brand">
                        <Cpu size={24} />
                        <span>Schedulify</span>
                    </Link>

                    <div className="auth-topbar-right">
                        <span>{switchText}</span>

                        <Link
                            to={switchHref}
                            replace
                            className="pill pill-outline"
                        >
                            {switchLabel}
                        </Link>

                        <ThemeToggle />
                    </div>

                </div>
            </header>


            {/* SPLIT */}

            <main className="auth-split">

                {/* FORM SIDE */}

                <section className="auth-form-side">

                    <button
                        type="button"
                        className="auth-back"
                        onClick={goBack}
                    >
                        <ArrowLeft size={16} />
                        Go Back
                    </button>

                    <div className="auth-form-wrap">
                        {children}
                    </div>

                </section>


                {/* ARTWORK CARD */}

                <aside className="auth-visual" aria-label="Schedulify preview">

                    <div className="auth-art">
                        {art === "compare" ? <CompareArt /> : <QueueArt />}
                    </div>

                    <div className="auth-visual-content">

                        <p className="auth-quote">
                            <span className="auth-quote-light">{quoteLight}</span>
                            <strong className="auth-quote-bold">{quoteBold}</strong>
                        </p>

                        <div className="auth-stats">
                            {STATS.map((stat) => (
                                <div className="auth-stat" key={stat.label}>
                                    <strong>{stat.value}</strong>
                                    <span>{stat.label}</span>
                                </div>
                            ))}
                        </div>

                    </div>

                </aside>

            </main>

        </div>
    );
}