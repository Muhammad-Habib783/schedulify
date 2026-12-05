import { useEffect, useMemo, useState } from "react";

import { Link } from "react-router-dom";

import {
    Pause,
    Play,
    Plus,
    RotateCcw,
    SkipBack,
    SkipForward,
    Trash2
} from "lucide-react";

import {
    IDLE,
    MAX_PROCESSES,
    getActiveAlgorithms,
    getAlgorithm,
    runAlgorithm,
    validateInput
} from "../../data/algorithms";

import { DEFAULT_QUANTUM, SAMPLE_PROCESSES } from "../../data/sampleData";

import { formatDate, getHistory, getProcessSets } from "../../utils/helpers";

import "../../styles/visualizer.css";


/* =========================================================
   CONSTANTS
========================================================= */

const SPEEDS = [
    { label: "0.5×", ms: 1200 },
    { label: "1×", ms: 700 },
    { label: "2×", ms: 350 },
    { label: "4×", ms: 160 }
];

const SOURCES = [
    { key: "custom", label: "Custom" },
    { key: "sets", label: "Saved sets" },
    { key: "history", label: "History" }
];

const STATE_LABEL = {
    new: "Not arrived",
    ready: "Ready",
    running: "Running",
    done: "Done"
};

/* Stage geometry (SVG units) */

const W = 960;
const H = 360;
const TOKEN_W = 40;
const TOKEN_H = 30;
const PITCH = 44;
const ZONE_Y = 56;
const ZONE_H = 270;
const READY_COLS = 6;

const NEW_ZONE = { x: 16, w: 184 };
const READY_ZONE = { x: 236, w: 312 };
const DONE_ZONE = { x: 770, w: 174 };
const CPU = { x: 584, y: 121, w: 150, h: 140 };
const MID_Y = ZONE_Y + ZONE_H / 2;

const rowY = (row) => ZONE_Y + 40 + row * 46;

const gridSlot = (zone, index, cols) => ({
    x: zone.x + (zone.w - (cols * PITCH - 4)) / 2 + (index % cols) * PITCH,
    y: rowY(Math.floor(index / cols))
});


/* =========================================================
   SMALL HELPERS
========================================================= */

let uidCounter = 0;

const nextUid = () => {
    uidCounter += 1;
    return uidCounter;
};

const toNumber = (text) => (text.trim() === "" ? NaN : Number(text));

/* Input filters: only digits in number cells, a safe set in IDs */

const digits = (text) => text.replace(/\D/g, "").slice(0, 3);
const cleanId = (text) => text.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 6);

const shade = (index) => `var(--g${(Math.max(index, 0) % 6) + 1})`;

const toRow = (process) => ({
    uid: nextUid(),
    id: String(process.id),
    arrival: String(process.arrival),
    burst: String(process.burst),
    priority: String(process.priority ?? 1),
    queue: String(process.queue ?? 1)
});

const blankRow = (number) => ({
    uid: nextUid(),
    id: `P${number}`,
    arrival: "0",
    burst: "1",
    priority: "1",
    queue: "1"
});

const shortOf = (key) => {
    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.short : key;
};

/* Time a process has already run before moment t */

const ranBefore = (timeline, id, t) =>
    timeline.reduce(
        (sum, slice) =>
            slice.id === id
                ? sum + Math.max(0, Math.min(slice.end, t) - slice.start)
                : sum,
        0
    );


/* =========================================================
   WHAT THE CPU PICKED, AND WHY
   [reason, value shown for the winner and the others]
========================================================= */

const PICK = {
    fcfs: ["arrived first", (p) => `arrival ${p.arrival}`],
    sjf: ["has the shortest burst", (p) => `burst ${p.burst}`],
    ljf: ["has the longest burst", (p) => `burst ${p.burst}`],
    priority: ["has the highest priority", (p) => `priority ${p.priority}`],
    pps: ["has the highest priority", (p) => `priority ${p.priority}`],
    srtf: ["has the least time left", (p, c) => `${c.left(p)} left`],
    lrtf: ["has the most time left", (p, c) => `${c.left(p)} left`],
    hrrn: ["has the highest response ratio", (p, c) => `ratio ${c.ratio(p).toFixed(2)}`],
    hrrnp: ["has the highest response ratio", (p, c) => `ratio ${c.ratio(p).toFixed(2)}`],
    mlq: ["is in the highest queue", (p) => `queue ${p.queue}`],
    mlqp: ["is in the highest queue", (p) => `queue ${p.queue}`]
};

function describeSlice(algo, slice, processes, timeline, quantum) {
    if (slice.id === IDLE) {
        return `No process is ready, so the CPU idles until t=${slice.end}.`;
    }

    const now = slice.start;
    const pick = processes.find((process) => process.id === slice.id);

    if (!pick) return algo.rule;

    if (algo.mode === "rr") {
        return `Round Robin: ${pick.id} is next in line. Each turn lasts up to ${quantum} units.`;
    }

    if (algo.mode === "prr") {
        return `${pick.id} is in the highest priority level (${pick.priority}) and next in its turn order. Each turn lasts up to ${quantum} units.`;
    }

    const rule = PICK[algo.key];

    if (!rule) return algo.rule;

    const context = {
        left: (p) => p.burst - ranBefore(timeline, p.id, now),
        ratio: (p) =>
            (now - p.arrival - ranBefore(timeline, p.id, now) + p.burst) / p.burst
    };

    const rivals = processes.filter(
        (p) => p.id !== pick.id && p.arrival <= now && context.left(p) > 0
    );

    let text = `${algo.short} runs ${pick.id} because it ${rule[0]} (${rule[1](pick, context)}).`;

    if (rivals.length > 0) {
        const shown = rivals
            .slice(0, 5)
            .map((p) => `${p.id} (${rule[1](p, context)})`)
            .join(", ");

        text += ` Also waiting: ${shown}${
            rivals.length > 5 ? ` and ${rivals.length - 5} more` : ""
        }.`;
    }

    return text;
}


/* =========================================================
   STATE OF EVERY PROCESS AT TIME t
   The ready queue is ordered by when each process actually
   gets the CPU next, so it is right for every algorithm.
========================================================= */

function takeSnapshot(result, processes, t) {
    const { timeline, rows } = result;

    const current = timeline.find((s) => s.start <= t && s.end > t) || null;
    const runningId = current && current.id !== IDLE ? current.id : null;

    const info = {};

    processes.forEach((process, index) => {
        const row = rows.find((item) => item.id === process.id);
        const ran = ranBefore(timeline, process.id, t);
        const remaining = process.burst - ran;

        let state = "ready";

        if (process.arrival > t) state = "new";
        else if (remaining <= 0) state = "done";
        else if (process.id === runningId) state = "running";

        let nextStart = Infinity;

        timeline.forEach((s) => {
            if (s.id === process.id && s.start >= t) {
                nextStart = Math.min(nextStart, s.start);
            }
        });

        info[process.id] = {
            index,
            state,
            ran,
            remaining,
            nextStart,
            completion: row.completion,
            waiting:
                state === "new"
                    ? 0
                    : state === "done"
                      ? row.waiting
                      : t - process.arrival - ran,
            turnaround: state === "done" ? row.turnaround : null
        };
    });

    const pick = (state, compare) =>
        processes
            .filter((p) => info[p.id].state === state)
            .sort(compare)
            .map((p) => p.id);

    const newIds = pick(
        "new",
        (a, b) => a.arrival - b.arrival || info[a.id].index - info[b.id].index
    );

    const readyIds = pick(
        "ready",
        (a, b) =>
            info[a.id].nextStart - info[b.id].nextStart ||
            info[a.id].index - info[b.id].index
    );

    const doneIds = pick(
        "done",
        (a, b) =>
            info[a.id].completion - info[b.id].completion ||
            info[a.id].index - info[b.id].index
    );

    let busy = 0;

    timeline.forEach((s) => {
        if (s.id !== IDLE) busy += Math.max(0, Math.min(s.end, t) - s.start);
    });

    const arrived = processes.filter((p) => info[p.id].state !== "new");

    return {
        info,
        runningId,
        current,
        newIds,
        readyIds,
        doneIds,
        utilization: t > 0 ? (busy / t) * 100 : 0,
        avgWait:
            arrived.length > 0
                ? arrived.reduce((sum, p) => sum + info[p.id].waiting, 0) /
                  arrived.length
                : 0
    };
}


/* =========================================================
   EVENT LOG (built once per run, filtered by the clock)
========================================================= */

function buildEvents(result, processes) {
    const { timeline } = result;
    const events = [];
    const started = new Set();

    processes.forEach((p) => {
        events.push({ t: p.arrival, order: 1, kind: "arrive", text: `${p.id} arrives` });
    });

    timeline.forEach((s) => {
        if (s.id === IDLE) {
            events.push({ t: s.start, order: 2, kind: "idle", text: `CPU idle until t=${s.end}` });
            return;
        }

        const process = processes.find((p) => p.id === s.id);

        events.push({
            t: s.start,
            order: 2,
            kind: "start",
            text: started.has(s.id) ? `${s.id} resumes` : `${s.id} starts`
        });

        started.add(s.id);

        const left = process.burst - ranBefore(timeline, s.id, s.end);

        events.push({
            t: s.end,
            order: 0,
            kind: left > 0 ? "preempt" : "finish",
            text: left > 0 ? `${s.id} stops, ${left} left` : `${s.id} finishes`
        });
    });

    return events
        .sort((a, b) => a.t - b.t || a.order - b.order)
        .map((event, index) => ({ ...event, id: index }));
}


/* Time labels under the timeline: skip any that sit too close */

function buildTicks(timeline, total) {
    const times = [0, ...timeline.map((slice) => slice.end)];
    const ticks = [];

    let last = -100;

    times.forEach((time, index) => {
        const position = (time / total) * 100;
        const edge = index === 0 || index === times.length - 1;

        if (edge || (position - last >= 4 && 100 - position >= 4)) {
            ticks.push({ time, position });
            last = position;
        }
    });

    return ticks;
}

const shiftFor = (position) => {
    if (position === 0) return "translateX(0)";
    if (position === 100) return "translateX(-100%)";

    return "translateX(-50%)";
};


/* One table cell: ID cells take letters and digits, the rest digits only */

function Cell({ value, onChange, label, text }) {
    return (
        <input
            className={text ? "cell-input" : "cell-input num"}
            value={value}
            onChange={(event) =>
                onChange(
                    text ? cleanId(event.target.value) : digits(event.target.value)
                )
            }
            aria-label={label}
            inputMode={text ? "text" : "numeric"}
            autoComplete="off"
        />
    );
}


/* =========================================================
   PAGE
========================================================= */

export default function AlgorithmVisualizer() {
    const active = useMemo(() => getActiveAlgorithms(), []);
    const history = useMemo(() => getHistory(), []);
    const sets = useMemo(() => getProcessSets(), []);

    const [algo, setAlgo] = useState(active[0].key);
    const [quantum, setQuantum] = useState(String(DEFAULT_QUANTUM));
    const [rows, setRows] = useState(() => SAMPLE_PROCESSES.map(toRow));

    const [source, setSource] = useState("custom");
    const [setId, setSetId] = useState("");
    const [recordId, setRecordId] = useState("");

    const [time, setTime] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(1);

    const current = getAlgorithm(algo) || active[0];

    /* the chip row also keeps an algorithm an admin switched off,
       if it came from an old history record */

    const chips = active.some((item) => item.key === current.key)
        ? active
        : [current, ...active];


    /* ---------- run the engine ---------- */

    const model = useMemo(() => {
        const q = toNumber(quantum);

        const parsed = rows.map((row) => ({
            id: row.id.trim(),
            arrival: toNumber(row.arrival),
            burst: toNumber(row.burst),
            priority: toNumber(row.priority),
            queue: toNumber(row.queue)
        }));

        const errors = validateInput(parsed, current.key, q);

        if (errors.length > 0) return { parsed, errors, result: null };

        const clean = parsed.map((p) => ({
            ...p,
            priority: Number.isInteger(p.priority) ? p.priority : 0,
            queue: Number.isInteger(p.queue) ? p.queue : 1
        }));

        return {
            parsed: clean,
            errors,
            result: runAlgorithm(
                current.key,
                clean,
                current.usesQuantum ? q : DEFAULT_QUANTUM
            )
        };
    }, [rows, current, quantum]);

    const { parsed, errors, result } = model;

    const maxTime = result ? result.totalTime : 0;
    const t = Math.min(time, maxTime);
    const tickMs = SPEEDS[speed].ms;
    const running = Boolean(playing && result && t < maxTime);


    /* ---------- playback clock ---------- */

    useEffect(() => {
        if (!running) return undefined;

        const timer = setTimeout(
            () => setTime(Math.min(t + 1, maxTime)),
            tickMs
        );

        return () => clearTimeout(timer);
    }, [running, t, maxTime, tickMs]);

    const reset = () => {
        setTime(0);
        setPlaying(false);
    };

    const toggle = () => {
        if (!result) return;

        if (t >= maxTime) {
            setTime(0);
            setPlaying(true);
        } else {
            setPlaying(!playing);
        }
    };

    const step = (delta) => {
        if (!result) return;

        setPlaying(false);
        setTime(Math.max(0, Math.min(t + delta, maxTime)));
    };

    /* Space, arrow keys and R (ignored while typing in a field) */

    useEffect(() => {
        const onKey = (event) => {
            const tag = event.target.tagName;

            if (["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(tag)) return;

            if (event.code === "Space") {
                event.preventDefault();
                toggle();
            } else if (event.key === "ArrowRight") {
                step(1);
            } else if (event.key === "ArrowLeft") {
                step(-1);
            } else if (event.key.toLowerCase() === "r") {
                reset();
            }
        };

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    });

    const scrub = (event) => {
        if (!result) return;

        const box = event.currentTarget.getBoundingClientRect();
        const ratio = (event.clientX - box.left) / box.width;

        setPlaying(false);
        setTime(Math.max(0, Math.min(Math.round(ratio * maxTime), maxTime)));
    };


    /* ---------- editing (every edit restarts the run) ---------- */

    const editRows = (next) => {
        setRows(next);
        reset();
    };

    const updateCell = (uid, field, value) => {
        editRows(
            rows.map((row) => (row.uid === uid ? { ...row, [field]: value } : row))
        );
    };

    const addRow = () => {
        const used = new Set(rows.map((row) => row.id.trim()));

        let number = 1;

        while (used.has(`P${number}`)) number += 1;

        editRows([...rows, blankRow(number)]);
    };

    const removeRow = (uid) => {
        if (rows.length > 1) editRows(rows.filter((row) => row.uid !== uid));
    };

    const loadSample = () => {
        setSource("custom");
        setQuantum(String(DEFAULT_QUANTUM));
        editRows(SAMPLE_PROCESSES.map(toRow));
    };

    const chooseAlgo = (key) => {
        setAlgo(key);
        reset();
    };

    const loadSet = (id) => {
        const found = sets.find((item) => item.id === id);

        if (!found) return;

        setSetId(found.id);
        editRows(found.processes.map(toRow));
    };

    const loadRecord = (id) => {
        const found = history.find((item) => item.id === id);

        if (!found) return;

        setRecordId(found.id);

        if (getAlgorithm(found.algorithm)) setAlgo(found.algorithm);

        setQuantum(String(found.quantum));
        editRows(found.processes.map(toRow));
    };

    const pickSource = (key) => {
        setSource(key);

        if (key === "sets" && sets.length > 0) loadSet(setId || sets[0].id);

        if (key === "history" && history.length > 0) {
            loadRecord(recordId || history[0].id);
        }
    };


    /* ---------- what to draw at time t ---------- */

    const snap = useMemo(
        () => (result ? takeSnapshot(result, parsed, t) : null),
        [result, parsed, t]
    );

    const events = useMemo(
        () => (result ? buildEvents(result, parsed) : []),
        [result, parsed]
    );

    const shownEvents = events.filter((event) => event.t <= t).slice(-40).reverse();

    const ticks = result ? buildTicks(result.timeline, maxTime) : [];

    const sliceKey = snap && snap.current ? result.timeline.indexOf(snap.current) : -1;

    const finished = result && t >= maxTime;

    let headline = "Ready to start";
    let explanation = "Press Play, or step through one time unit at a time.";

    if (result && snap) {
        if (finished) {
            headline = "All processes finished";
            explanation = `The last process completed at t=${maxTime}. Press Replay to watch it again.`;
        } else if (snap.current) {
            headline = snap.runningId ? `Running ${snap.runningId}` : "CPU idle";
            explanation = describeSlice(
                current,
                snap.current,
                parsed,
                result.timeline,
                Number(quantum)
            );
        }
    }

    const tokenPosition = (id) => {
        const state = snap.info[id].state;

        if (state === "running") {
            return { x: CPU.x + (CPU.w - TOKEN_W) / 2, y: CPU.y + 44 };
        }

        if (state === "ready") {
            const i = snap.readyIds.indexOf(id);
            const col = i % READY_COLS;

            return {
                x:
                    READY_ZONE.x +
                    (READY_ZONE.w - (READY_COLS * PITCH - 4)) / 2 +
                    (READY_COLS - 1 - col) * PITCH,
                y: rowY(Math.floor(i / READY_COLS))
            };
        }

        if (state === "done") {
            return gridSlot(DONE_ZONE, snap.doneIds.indexOf(id), 4);
        }

        return gridSlot(NEW_ZONE, snap.newIds.indexOf(id), 4);
    };

    const zones = snap
        ? [
              { zone: NEW_ZONE, label: "Not arrived", count: snap.newIds.length, dashed: true },
              { zone: READY_ZONE, label: "Ready queue", count: snap.readyIds.length },
              { zone: DONE_ZONE, label: "Done", count: snap.doneIds.length }
          ]
        : [];

    const running_p = snap && snap.runningId ? snap.info[snap.runningId] : null;
    const runningProcess = snap && snap.runningId
        ? parsed.find((p) => p.id === snap.runningId)
        : null;


    /* ---------- render ---------- */

    return (
        <div className="vz">

            {/* LEFT COLUMN: console + stage */}

            <div className="vz-main">

                {/* CONSOLE: algorithm, inputs, source */}

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Scheduler Console</h3>
                            <p>Pick an algorithm, edit the processes, then press Play.</p>
                        </div>

                        <div className="dash-actions">
                            <button type="button" className="pill pill-outline" onClick={loadSample}>
                                <RotateCcw size={15} />
                                Load Sample
                            </button>
                        </div>
                    </div>

                    <div className="vz-chips" role="radiogroup" aria-label="Algorithm">
                        {chips.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                role="radio"
                                aria-checked={item.key === current.key}
                                className="vz-chip-btn"
                                title={item.name}
                                onClick={() => chooseAlgo(item.key)}
                            >
                                {item.short}
                            </button>
                        ))}
                    </div>

                    <div className="vz-meta">
                        <div>
                            <strong>{current.name}</strong>
                            <span className="tag">
                                {current.preemptive ? "Preemptive" : "Non preemptive"}
                            </span>
                            <p>{current.rule}</p>
                        </div>

                        {current.usesQuantum && (
                            <label className="vz-quantum">
                                <span>
                                    {current.usesQueue ? "Time quantum (queue 1)" : "Time quantum"}
                                </span>

                                <input
                                    className="cell-input num"
                                    value={quantum}
                                    onChange={(event) => {
                                        setQuantum(digits(event.target.value));
                                        reset();
                                    }}
                                    inputMode="numeric"
                                    autoComplete="off"
                                    aria-label="Time quantum"
                                />
                            </label>
                        )}
                    </div>

                    <div className="dash-tabs three-up" role="tablist" aria-label="Process source">
                        {SOURCES.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                role="tab"
                                className="dash-tab"
                                aria-selected={source === item.key}
                                onClick={() => pickSource(item.key)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {source === "sets" && (
                        sets.length > 0 ? (
                            <label className="vz-source">
                                <span>Saved process set</span>

                                <select
                                    className="vz-select"
                                    value={setId}
                                    onChange={(event) => loadSet(event.target.value)}
                                >
                                    {sets.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.name} ({item.processes.length} processes)
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <p className="side-hint vz-source">
                                You have no saved sets yet.{" "}
                                <Link to="/dashboard/processes">Create one</Link>
                            </p>
                        )
                    )}

                    {source === "history" && (
                        history.length > 0 ? (
                            <label className="vz-source">
                                <span>Past simulation</span>

                                <select
                                    className="vz-select"
                                    value={recordId}
                                    onChange={(event) => loadRecord(event.target.value)}
                                >
                                    {history.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {formatDate(item.createdAt)} · {shortOf(item.algorithm)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <p className="side-hint vz-source">
                                No simulations yet.{" "}
                                <Link to="/dashboard/new">Run one</Link>
                            </p>
                        )
                    )}

                    {errors.length > 0 && (
                        <div className="dash-errors vz-errors" role="alert">
                            <strong>Fix these to start the visualizer:</strong>

                            <ul>
                                {errors.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                </section>


                {/* STAGE */}

                <section className="dash-card">

                    {result && snap ? (
                        <>
                            <svg
                                className="vz-svg"
                                viewBox={`0 0 ${W} ${H}`}
                                style={{ "--vz-move": `${Math.min(0.55, (tickMs / 1000) * 0.8)}s` }}
                                role="img"
                                aria-label="Processes moving between not arrived, ready queue, CPU and done"
                            >
                                <defs>
                                    <marker
                                        id="vz-arrow"
                                        viewBox="0 0 8 8"
                                        refX="6"
                                        refY="4"
                                        markerWidth="7"
                                        markerHeight="7"
                                        orient="auto"
                                    >
                                        <path d="M1 1 L6 4 L1 7" className="vz-arrow-head" />
                                    </marker>
                                </defs>

                                {zones.map(({ zone, label, count, dashed }) => (
                                    <g key={label}>
                                        <rect
                                            className={dashed ? "vz-zone dashed" : "vz-zone"}
                                            x={zone.x}
                                            y={ZONE_Y}
                                            width={zone.w}
                                            height={ZONE_H}
                                            rx="16"
                                        />
                                        <text className="vz-zone-label" x={zone.x + 14} y={ZONE_Y + 26}>
                                            {label}
                                        </text>
                                        <text
                                            className="vz-zone-count"
                                            x={zone.x + zone.w - 14}
                                            y={ZONE_Y + 26}
                                            textAnchor="end"
                                        >
                                            {count}
                                        </text>
                                    </g>
                                ))}

                                <text
                                    className="vz-hint"
                                    x={READY_ZONE.x + READY_ZONE.w - 14}
                                    y={ZONE_Y + ZONE_H - 12}
                                    textAnchor="end"
                                >
                                    front of the queue is on the right
                                </text>

                                {/* arrows between the zones */}

                                <path className="vz-link" markerEnd="url(#vz-arrow)" d={`M${NEW_ZONE.x + NEW_ZONE.w + 4} ${MID_Y} L${READY_ZONE.x - 6} ${MID_Y}`} />
                                <path className={running ? "vz-link live" : "vz-link"} markerEnd="url(#vz-arrow)" d={`M${READY_ZONE.x + READY_ZONE.w + 4} ${MID_Y} L${CPU.x - 16} ${MID_Y}`} />
                                <path className={running ? "vz-link live" : "vz-link"} markerEnd="url(#vz-arrow)" d={`M${CPU.x + CPU.w + 12} ${MID_Y} L${DONE_ZONE.x - 6} ${MID_Y}`} />

                                {/* CPU */}

                                <text className="vz-zone-label" x={CPU.x} y={CPU.y - 22}>
                                    CPU
                                </text>

                                {current.usesQuantum && (
                                    <text className="vz-zone-count" x={CPU.x + CPU.w} y={CPU.y - 22} textAnchor="end">
                                        quantum {quantum || "?"}
                                    </text>
                                )}

                                {[0, 1, 2, 3].map((i) => (
                                    <g key={i}>
                                        <line className="vz-pin" x1={CPU.x - 10} x2={CPU.x} y1={CPU.y + 22 + i * 32} y2={CPU.y + 22 + i * 32} />
                                        <line className="vz-pin" x1={CPU.x + CPU.w} x2={CPU.x + CPU.w + 10} y1={CPU.y + 22 + i * 32} y2={CPU.y + 22 + i * 32} />
                                        <line className="vz-pin" x1={CPU.x + 22 + i * 36} x2={CPU.x + 22 + i * 36} y1={CPU.y - 10} y2={CPU.y} />
                                        <line className="vz-pin" x1={CPU.x + 22 + i * 36} x2={CPU.x + 22 + i * 36} y1={CPU.y + CPU.h} y2={CPU.y + CPU.h + 10} />
                                    </g>
                                ))}

                                <rect className="vz-chip" x={CPU.x} y={CPU.y} width={CPU.w} height={CPU.h} rx="18" />
                                <rect className={snap.runningId ? "vz-core on" : "vz-core"} x={CPU.x + 28} y={CPU.y + 28} width={CPU.w - 56} height={CPU.h - 56} rx="12" />

                                {snap.runningId && (
                                    <rect key={`pulse-${sliceKey}`} className="vz-pulse" x={CPU.x} y={CPU.y} width={CPU.w} height={CPU.h} rx="18" />
                                )}

                                <text className="vz-cpu-status" x={CPU.x + CPU.w / 2} y={CPU.y + CPU.h + 34} textAnchor="middle">
                                    {finished
                                        ? "All done"
                                        : runningProcess
                                          ? `${runningProcess.id} · ${running_p.ran} of ${runningProcess.burst}`
                                          : "CPU idle"}
                                </text>

                                <rect className="vz-mini-track" x={CPU.x} y={CPU.y + CPU.h + 42} width={CPU.w} height="4" rx="2" />
                                <rect
                                    className="vz-mini-fill"
                                    x={CPU.x}
                                    y={CPU.y + CPU.h + 42}
                                    width={runningProcess ? (CPU.w * running_p.ran) / runningProcess.burst : 0}
                                    height="4"
                                    rx="2"
                                />

                                {/* process tokens */}

                                {parsed.map((process, index) => {
                                    const state = snap.info[process.id];
                                    const place = tokenPosition(process.id);

                                    return (
                                        <g
                                            key={process.id}
                                            className={`vz-token ${state.state}`}
                                            style={{ transform: `translate(${place.x}px, ${place.y}px)` }}
                                        >
                                            <title>
                                                {`${process.id}: ${STATE_LABEL[state.state]}, ${Math.max(state.remaining, 0)} left`}
                                            </title>

                                            <rect className="vz-body" width={TOKEN_W} height={TOKEN_H} rx="8" style={{ fill: shade(index) }} />
                                            <text className="vz-token-id" x={TOKEN_W / 2} y="20">
                                                {process.id}
                                            </text>

                                            <rect className="vz-mini-track" y={TOKEN_H + 3} width={TOKEN_W} height="3" rx="1.5" />
                                            <rect
                                                className="vz-mini-fill"
                                                y={TOKEN_H + 3}
                                                width={(TOKEN_W * Math.max(state.remaining, 0)) / process.burst}
                                                height="3"
                                                rx="1.5"
                                            />
                                        </g>
                                    );
                                })}
                            </svg>

                            <p className="vz-sr" aria-live="polite">
                                {`Time ${t}. ${snap.runningId ? `${snap.runningId} is running` : "CPU idle"}. Ready queue: ${snap.readyIds.join(", ") || "empty"}.`}
                            </p>
                        </>
                    ) : (
                        <div className="vz-empty">
                            <h3>Nothing to show yet</h3>
                            <p>Fix the process table below. The scheduler starts as soon as the values are valid.</p>
                        </div>
                    )}


                    {/* CONTROLS */}

                    <div className="vz-controls">

                        <div className="vz-buttons">
                            <button type="button" className="pill pill-outline" onClick={reset} disabled={!result || t === 0}>
                                <RotateCcw size={15} />
                                Reset
                            </button>

                            <button type="button" className="vz-icon" onClick={() => step(-1)} disabled={!result || t === 0} aria-label="Step back">
                                <SkipBack size={16} />
                            </button>

                            <button type="button" className="pill pill-solid vz-play" onClick={toggle} disabled={!result}>
                                {running ? <Pause size={16} /> : <Play size={16} />}
                                {running ? "Pause" : finished ? "Replay" : "Play"}
                            </button>

                            <button type="button" className="vz-icon" onClick={() => step(1)} disabled={!result || t >= maxTime} aria-label="Step forward">
                                <SkipForward size={16} />
                            </button>
                        </div>

                        <div className="vz-speed" role="group" aria-label="Speed">
                            {SPEEDS.map((item, index) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    aria-pressed={speed === index}
                                    onClick={() => setSpeed(index)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <span className="vz-clock">t = {t} / {maxTime}</span>

                    </div>


                    {/* TIMELINE: click anywhere to jump */}

                    {result && (
                        <div className="vz-timeline" style={{ "--vz-tick": `${tickMs}ms` }}>

                            <div className="vz-track" onClick={scrub} role="presentation">
                                {result.timeline.map((slice, index) => {
                                    const idle = slice.id === IDLE;
                                    const owner = parsed.findIndex((p) => p.id === slice.id);

                                    return (
                                        <div
                                            key={`${slice.id}-${index}`}
                                            className={
                                                (idle ? "vz-seg idle" : "vz-seg") +
                                                (slice.start >= t ? " future" : "")
                                            }
                                            style={{
                                                flexGrow: slice.end - slice.start,
                                                background: idle ? undefined : shade(owner)
                                            }}
                                        >
                                            {idle ? "Idle" : slice.id}
                                        </div>
                                    );
                                })}

                                <span className="vz-playhead" style={{ left: `${(t / maxTime) * 100}%` }} />
                            </div>

                            <div className="vz-axis">
                                {ticks.map((tick) => (
                                    <span
                                        key={tick.time}
                                        className="vz-tick"
                                        style={{ left: `${tick.position}%`, transform: shiftFor(tick.position) }}
                                    >
                                        {tick.time}
                                    </span>
                                ))}
                            </div>

                            <input
                                className="vz-range"
                                type="range"
                                min={0}
                                max={maxTime}
                                value={t}
                                onChange={(event) => {
                                    setPlaying(false);
                                    setTime(Number(event.target.value));
                                }}
                                aria-label="Timeline position"
                            />

                        </div>
                    )}

                </section>

            </div>


            {/* RIGHT COLUMN: DECISION, METRICS AND EVENT LOG */}

            {result && snap && (
                <div className="vz-side">

                    <section className="dash-card">

                        <div className="dash-card-head">
                            <div>
                                <h3>{headline}</h3>
                                <p>Why the scheduler made this choice</p>
                            </div>
                        </div>

                        <p className="vz-explain">{explanation}</p>

                        <div className="vz-metrics">
                            <div className="vz-metric">
                                <strong>{t}/{maxTime}</strong>
                                <span>Time</span>
                            </div>

                            <div className="vz-metric">
                                <strong>{Math.round(snap.utilization)}%</strong>
                                <span>CPU busy so far</span>
                            </div>

                            <div className="vz-metric">
                                <strong>{snap.avgWait.toFixed(2)}</strong>
                                <span>Avg wait so far</span>
                            </div>

                            <div className="vz-metric">
                                <strong>{snap.doneIds.length}/{parsed.length}</strong>
                                <span>Finished</span>
                            </div>
                        </div>

                    </section>

                    <section className="dash-card">

                        <div className="dash-card-head">
                            <div>
                                <h3>Event Log</h3>
                                <p>Newest first.</p>
                            </div>
                        </div>

                        <ol className="vz-log">
                            {shownEvents.map((event) => (
                                <li key={event.id} className={`vz-log-item ${event.kind}`}>
                                    <span className="vz-log-time">t={event.t}</span>
                                    <span>{event.text}</span>
                                </li>
                            ))}

                            {shownEvents.length === 0 && (
                                <li className="vz-log-item">
                                    <span className="vz-log-time">t=0</span>
                                    <span>Nothing has happened yet.</span>
                                </li>
                            )}
                        </ol>

                    </section>

                </div>
            )}


            {/* PROCESS TABLE: inputs on the left, live state on the right */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Processes</h3>
                        <p>Edit any value and the run restarts. The last three columns update live.</p>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="proc-table">
                        <thead>
                            <tr>
                                <th>Process ID</th>
                                <th>Arrival</th>
                                <th>Burst</th>
                                {current.usesPriority && <th>Priority</th>}
                                {current.usesQueue && <th>Queue</th>}
                                <th>State</th>
                                <th>Left</th>
                                <th>Waiting</th>
                                <th aria-label="Remove" />
                            </tr>
                        </thead>

                        <tbody>
                            {rows.map((row, index) => {
                                const live = snap && parsed[index] ? snap.info[parsed[index].id] : null;

                                return (
                                    <tr key={row.uid}>
                                        <td>
                                            <Cell text label={`Process ID, row ${index + 1}`} value={row.id} onChange={(value) => updateCell(row.uid, "id", value)} />
                                        </td>

                                        <td>
                                            <Cell label={`Arrival time, row ${index + 1}`} value={row.arrival} onChange={(value) => updateCell(row.uid, "arrival", value)} />
                                        </td>

                                        <td>
                                            <Cell label={`Burst time, row ${index + 1}`} value={row.burst} onChange={(value) => updateCell(row.uid, "burst", value)} />
                                        </td>

                                        {current.usesPriority && (
                                            <td>
                                                <Cell label={`Priority, row ${index + 1}`} value={row.priority} onChange={(value) => updateCell(row.uid, "priority", value)} />
                                            </td>
                                        )}

                                        {current.usesQueue && (
                                            <td>
                                                <Cell label={`Queue, row ${index + 1}`} value={row.queue} onChange={(value) => updateCell(row.uid, "queue", value)} />
                                            </td>
                                        )}

                                        <td>
                                            {live ? (
                                                <span className={`vz-state ${live.state}`}>{STATE_LABEL[live.state]}</span>
                                            ) : (
                                                "–"
                                            )}
                                        </td>

                                        <td className="vz-num">{live ? Math.max(live.remaining, 0) : "–"}</td>
                                        <td className="vz-num">{live ? live.waiting : "–"}</td>

                                        <td>
                                            <button
                                                type="button"
                                                className="icon-button"
                                                onClick={() => removeRow(row.uid)}
                                                disabled={rows.length === 1}
                                                aria-label={`Remove row ${index + 1}`}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <button
                    type="button"
                    className="add-row"
                    onClick={addRow}
                    disabled={rows.length >= MAX_PROCESSES}
                >
                    <Plus size={16} />
                    Add Process ({rows.length}/{MAX_PROCESSES})
                </button>

                <p className="side-hint vz-keys">
                    Keys: Space plays or pauses, ← and → step, R resets.
                </p>

            </section>

        </div>
    );
}