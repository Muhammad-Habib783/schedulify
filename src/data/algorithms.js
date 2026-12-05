/* =========================================================
   SCHEDULING ENGINE AND ALGORITHM REGISTRY
   Every algorithm is one entry in REGISTRY. Forms, Gantt
   charts, comparison, history and the admin panel all read
   from it. To add an algorithm: add an entry, and if it needs
   a new selection rule, add a comparator below.

   Rules (from the project proposal):
   - Ties are broken by arrival time, then Process ID.
   - A smaller priority number means a higher priority.
   - A smaller queue number means a higher queue.
   - Round Robin: a new arrival queues before a preempted process.
   - Multilevel Queue: queue 1 runs Round Robin, queues 2 and 3
     run FCFS. A higher queue always runs before a lower one.
   - Idle CPU time is recorded in the timeline.
========================================================= */

export const IDLE = "__idle__";
export const MAX_PROCESSES = 20;
export const MLQ_QUEUES = 3;


/* ---------- registry ---------- */

function entry(config) {
    const inputs = ["Arrival time", "Burst time"];

    if (config.usesPriority) inputs.push("Priority");
    if (config.usesQueue) inputs.push("Queue number");
    if (config.usesQuantum) inputs.push("Time quantum");

    return {
        usesPriority: false,
        usesQueue: false,
        usesQuantum: false,
        defaultEnabled: false,
        custom: false,
        base: config.key,
        inputs,
        ...config
    };
}

/* Order = tab order. The first 8 are enabled by default;
   the rest are the library the admin can switch on. */

export const REGISTRY = [
    entry({
        key: "fcfs",
        short: "FCFS",
        name: "First Come First Served",
        mode: "np",
        preemptive: false,
        defaultEnabled: true,
        rule: "Runs the process that arrived first. Ties are broken by Process ID.",
        bestFor: "Simple batch work where arrival order is the fair order.",
        watchOut: "One long process at the front delays every short one behind it (the convoy effect)."
    }),
    entry({
        key: "sjf",
        short: "SJF",
        name: "Shortest Job First",
        mode: "np",
        preemptive: false,
        defaultEnabled: true,
        rule: "When the CPU is free, runs the arrived process with the shortest burst time.",
        bestFor: "Keeping the average waiting time low when burst times are known.",
        watchOut: "Long processes can starve while shorter ones keep arriving."
    }),
    entry({
        key: "priority",
        short: "Priority",
        name: "Priority Scheduling",
        mode: "np",
        preemptive: false,
        usesPriority: true,
        defaultEnabled: true,
        rule: "When the CPU is free, runs the arrived process with the highest priority. A smaller number means a higher priority.",
        bestFor: "Workloads where some processes are clearly more important.",
        watchOut: "Low priority processes can starve unless aging is used."
    }),
    entry({
        key: "mlq",
        short: "MLQ",
        name: "Multilevel Queue (Non-preemptive)",
        mode: "mlq",
        preemptive: false,
        usesQueue: true,
        usesQuantum: true,
        defaultEnabled: true,
        rule: `Processes sit in queues 1 to ${MLQ_QUEUES}. Queue 1 (highest) uses Round Robin with the time quantum. Queues 2 and 3 use FCFS. A higher queue runs first, but a lower queue process that has started is never interrupted.`,
        bestFor: "Systems that separate interactive work from batch work.",
        watchOut: "Lower queues can starve while higher queues stay busy."
    }),
    entry({
        key: "srtf",
        short: "SRTF",
        name: "Shortest Remaining Time First",
        mode: "p",
        preemptive: true,
        defaultEnabled: true,
        rule: "Always runs the arrived process with the least time remaining, and preempts when a shorter one arrives.",
        bestFor: "The lowest average waiting time of the simple rules.",
        watchOut: "Long processes can starve, and it switches often."
    }),
    entry({
        key: "pps",
        short: "Priority-P",
        name: "Preemptive Priority Scheduling",
        mode: "p",
        preemptive: true,
        usesPriority: true,
        defaultEnabled: true,
        rule: "Always runs the arrived process with the highest priority, and preempts when a higher priority one arrives. A smaller number means a higher priority.",
        bestFor: "Urgent processes that must start the moment they arrive.",
        watchOut: "Low priority processes can starve."
    }),
    entry({
        key: "mlqp",
        short: "MLQ-P",
        name: "Multilevel Queue (Preemptive)",
        mode: "mlqp",
        preemptive: true,
        usesQueue: true,
        usesQuantum: true,
        defaultEnabled: true,
        rule: `Processes sit in queues 1 to ${MLQ_QUEUES}. Queue 1 (highest) uses Round Robin with the time quantum. Queues 2 and 3 use FCFS. A process arriving in a higher queue takes the CPU at once, and the interrupted process resumes first in its own queue.`,
        bestFor: "Systems where interactive work must beat batch work immediately.",
        watchOut: "Lower queues can starve while higher queues stay busy."
    }),
    entry({
        key: "rr",
        short: "Round Robin",
        name: "Round Robin",
        mode: "rr",
        preemptive: true,
        usesQuantum: true,
        defaultEnabled: true,
        rule: "Runs each process for up to one time quantum, then puts it at the back of the queue if work remains.",
        bestFor: "Time sharing, where every process should get the CPU quickly.",
        watchOut: "A tiny quantum means many switches. A huge one behaves like FCFS."
    }),

    /* ---- library: off until an admin enables them ---- */

    entry({
        key: "ljf",
        short: "LJF",
        name: "Longest Job First",
        mode: "np",
        preemptive: false,
        rule: "When the CPU is free, runs the arrived process with the longest burst time.",
        bestFor: "Comparing against SJF to see the cost of running long jobs first.",
        watchOut: "Short processes can wait a long time behind long ones."
    }),
    entry({
        key: "lrtf",
        short: "LRTF",
        name: "Longest Remaining Time First",
        mode: "p",
        preemptive: true,
        rule: "Always runs the arrived process with the most time remaining, and preempts when a longer one arrives.",
        bestFor: "Studying the opposite of SRTF.",
        watchOut: "Average waiting time is usually high."
    }),
    entry({
        key: "hrrn",
        short: "HRRN",
        name: "Highest Response Ratio Next",
        mode: "np",
        preemptive: false,
        rule: "When the CPU is free, runs the process with the highest (waiting + burst) / burst. Waiting raises the ratio, so nothing starves.",
        bestFor: "Balancing short jobs against long waiting ones.",
        watchOut: "The ratio must be recalculated at every decision."
    }),
    entry({
        key: "hrrnp",
        short: "HRRN-P",
        name: "Highest Response Ratio Next (Preemptive)",
        mode: "p",
        preemptive: true,
        rule: "Recalculates the response ratio every time unit and runs the process with the highest one.",
        bestFor: "Fairness with quick reaction to long waits.",
        watchOut: "Switches often."
    }),
    entry({
        key: "prr",
        short: "Priority + RR",
        name: "Priority With Round Robin",
        mode: "prr",
        preemptive: true,
        usesPriority: true,
        usesQuantum: true,
        rule: "Runs the highest priority level first. Processes with the same priority share the CPU in Round Robin.",
        bestFor: "Mixed workloads with several processes at each priority.",
        watchOut: "Lower priority levels can starve."
    })
];

export const ALGORITHM_LIST = REGISTRY.slice(0, 4);

/* Kept for the admin page until it is rebuilt around the library */

export const BASE_OPTIONS = REGISTRY.map(
    ({ key, short, name, preemptive, rule }) => ({
        key,
        short,
        name,
        preemptive,
        rule
    })
);

export const getAlgorithm = (key) =>
    REGISTRY.find((algorithm) => algorithm.key === key);

export const getAllAlgorithms = () => REGISTRY;


/* ---------- on / off switches (admin) ---------- */

/* The switches live in Firestore (settings/app). loadAlgorithmSwitches()
   puts them in memory, and every change is passed to the saver that
   adminData.js registers with onAlgorithmSwitch(). */

let overrides = {};
let saver = null;

export function loadAlgorithmSwitches(data) {
    overrides =
        data && typeof data === "object" && !Array.isArray(data)
            ? { ...data }
            : {};
}

export function onAlgorithmSwitch(callback) {
    saver = callback;
}

export function isAlgorithmEnabled(key) {
    if (key in overrides) return Boolean(overrides[key]);

    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.defaultEnabled : false;
}

/* Algorithms users are allowed to run */

export const getActiveAlgorithms = () =>
    REGISTRY.filter((algorithm) => isAlgorithmEnabled(algorithm.key));

/* Returns an error message, or null on success */

export function setAlgorithmEnabled(key, enabled) {
    if (
        !enabled &&
        getActiveAlgorithms().filter((item) => item.key !== key).length === 0
    ) {
        return "At least one algorithm must stay enabled.";
    }

    overrides = { ...overrides, [key]: enabled };

    if (saver) saver({ ...overrides });

    return null;
}
/* The library replaces custom algorithms */

export const addCustomAlgorithm = () =>
    "Algorithms now come from the library. Switch one on instead.";

export const removeCustomAlgorithm = () => {};


/* ---------- validation ---------- */

const isWhole = (value) => typeof value === "number" && Number.isInteger(value);

export function validateInput(processes, algorithmKey, quantum) {
    const errors = [];
    const algorithm = getAlgorithm(algorithmKey);

    if (!algorithm) errors.push("Choose an algorithm.");

    if (processes.length === 0) errors.push("Add at least one process.");

    if (processes.length > MAX_PROCESSES) {
        errors.push(`Use at most ${MAX_PROCESSES} processes.`);
    }

    const seen = new Set();

    processes.forEach((process, index) => {
        const label = process.id || `Row ${index + 1}`;

        if (!process.id) {
            errors.push(`Row ${index + 1}: enter a Process ID.`);
        } else if (seen.has(process.id)) {
            errors.push(`Process ID "${process.id}" is used more than once.`);
        } else {
            seen.add(process.id);
        }

        if (!isWhole(process.arrival) || process.arrival < 0) {
            errors.push(`${label}: arrival time must be a whole number, 0 or more.`);
        }

        if (!isWhole(process.burst) || process.burst < 1) {
            errors.push(`${label}: burst time must be a whole number, 1 or more.`);
        }

        if (
            algorithm &&
            algorithm.usesPriority &&
            (!isWhole(process.priority) || process.priority < 0)
        ) {
            errors.push(`${label}: priority must be a whole number, 0 or more.`);
        }

        if (
            algorithm &&
            algorithm.usesQueue &&
            (!isWhole(process.queue) ||
                process.queue < 1 ||
                process.queue > MLQ_QUEUES)
        ) {
            errors.push(`${label}: queue must be a whole number from 1 to ${MLQ_QUEUES}.`);
        }
    });

    if (algorithm && algorithm.usesQuantum && (!isWhole(quantum) || quantum < 1)) {
        errors.push("Time quantum must be a whole number, 1 or more.");
    }

    return errors;
}


/* ---------- selection rules ---------- */

const compareIds = (a, b) => a.localeCompare(b, undefined, { numeric: true });

const byArrival = (a, b) => a.arrival - b.arrival || compareIds(a.id, b.id);

/* ctx = { time, remaining } (remaining is null for non-preemptive runs) */

function ratio(process, ctx) {
    const done = ctx.remaining ? process.burst - ctx.remaining[process.id] : 0;
    const waiting = ctx.time - process.arrival - done;

    return (waiting + process.burst) / process.burst;
}

function byRatio(a, b, ctx) {
    const difference = ratio(b, ctx) - ratio(a, ctx);

    return Math.abs(difference) > 1e-9 ? difference : byArrival(a, b);
}

const RULES = {
    fcfs: byArrival,
    sjf: (a, b) => a.burst - b.burst || byArrival(a, b),
    ljf: (a, b) => b.burst - a.burst || byArrival(a, b),
    priority: (a, b) => a.priority - b.priority || byArrival(a, b),
    hrrn: byRatio,

    srtf: (a, b, ctx) =>
        ctx.remaining[a.id] - ctx.remaining[b.id] || byArrival(a, b),
    lrtf: (a, b, ctx) =>
        ctx.remaining[b.id] - ctx.remaining[a.id] || byArrival(a, b),
    pps: (a, b) => a.priority - b.priority || byArrival(a, b),
    hrrnp: byRatio
};


/* ---------- schedulers ---------- */

function runNonPreemptive(list, rule) {
    const pending = [...list];
    const timeline = [];
    let time = 0;

    while (pending.length > 0) {
        const ready = pending.filter((process) => process.arrival <= time);

        if (ready.length === 0) {
            const next = Math.min(...pending.map((process) => process.arrival));

            timeline.push({ id: IDLE, start: time, end: next });
            time = next;
            continue;
        }

        const ctx = { time, remaining: null };

        ready.sort((a, b) => rule(a, b, ctx));

        const job = ready[0];

        timeline.push({ id: job.id, start: time, end: time + job.burst });
        time += job.burst;
        pending.splice(pending.indexOf(job), 1);
    }

    return timeline;
}


/* Decides again after every time unit, so a better process can preempt. */

function runPreemptive(list, rule) {
    const remaining = {};

    list.forEach((process) => {
        remaining[process.id] = process.burst;
    });

    const timeline = [];
    let time = 0;
    let left = list.length;

    while (left > 0) {
        const ready = list.filter(
            (process) => process.arrival <= time && remaining[process.id] > 0
        );

        if (ready.length === 0) {
            const next = Math.min(
                ...list
                    .filter((process) => remaining[process.id] > 0)
                    .map((process) => process.arrival)
            );

            timeline.push({ id: IDLE, start: time, end: next });
            time = next;
            continue;
        }

        const ctx = { time, remaining };

        ready.sort((a, b) => rule(a, b, ctx));

        const job = ready[0];

        timeline.push({ id: job.id, start: time, end: time + 1 });

        remaining[job.id] -= 1;
        time += 1;

        if (remaining[job.id] === 0) left -= 1;
    }

    return timeline;
}


function runRoundRobin(list, quantum) {
    const sorted = list
        .map((process) => ({ ...process, remaining: process.burst }))
        .sort(byArrival);

    const queue = [];
    const timeline = [];
    let index = 0;
    let time = 0;

    const admitArrivals = () => {
        while (index < sorted.length && sorted[index].arrival <= time) {
            queue.push(sorted[index]);
            index += 1;
        }
    };

    admitArrivals();

    while (queue.length > 0 || index < sorted.length) {
        if (queue.length === 0) {
            const next = sorted[index].arrival;

            timeline.push({ id: IDLE, start: time, end: next });
            time = next;
            admitArrivals();
            continue;
        }

        const current = queue.shift();
        const run = Math.min(quantum, current.remaining);

        timeline.push({ id: current.id, start: time, end: time + run });

        time += run;
        current.remaining -= run;

        /* new arrivals queue before the preempted process */

        admitArrivals();

        if (current.remaining > 0) queue.push(current);
    }

    return timeline;
}


/* Multilevel Queue: queue 1 is Round Robin, queues 2 and 3 are FCFS.
   The CPU always serves the highest queue that has a ready process.
   preemptive = false: a queue 2 or 3 process that has started runs to
   the end. preemptive = true: it stops as soon as a process arrives
   in a higher queue, and resumes first in its own queue later. */

function runMultilevel(list, quantum, preemptive) {
    const remaining = {};

    list.forEach((process) => {
        remaining[process.id] = process.burst;
    });

    const sorted = [...list].sort(byArrival);
    const roundRobin = [];
    const admitted = new Set();
    const timeline = [];

    let time = 0;
    let left = list.length;

    const admit = () => {
        sorted.forEach((process) => {
            if (process.arrival <= time && !admitted.has(process.id)) {
                admitted.add(process.id);

                if (process.queue === 1) roundRobin.push(process);
            }
        });
    };

    while (left > 0) {
        admit();

        const ready = list.filter(
            (process) => process.arrival <= time && remaining[process.id] > 0
        );

        if (ready.length === 0) {
            const next = Math.min(
                ...list
                    .filter((process) => remaining[process.id] > 0)
                    .map((process) => process.arrival)
            );

            timeline.push({ id: IDLE, start: time, end: next });
            time = next;
            continue;
        }

        const top = Math.min(...ready.map((process) => process.queue));

        if (top === 1) {
            const job = roundRobin.shift();
            const run = Math.min(quantum, remaining[job.id]);

            timeline.push({ id: job.id, start: time, end: time + run });

            time += run;
            remaining[job.id] -= run;

            /* new arrivals queue before the interrupted process */

            admit();

            if (remaining[job.id] > 0) {
                roundRobin.push(job);
            } else {
                left -= 1;
            }

            continue;
        }

        const job = ready
            .filter((process) => process.queue === top)
            .sort(byArrival)[0];

        let run = remaining[job.id];

        if (preemptive) {
            const arrivals = list
                .filter(
                    (process) => process.arrival > time && process.queue < top
                )
                .map((process) => process.arrival);

            if (arrivals.length > 0) {
                run = Math.min(run, Math.min(...arrivals) - time);
            }
        }

        timeline.push({ id: job.id, start: time, end: time + run });

        time += run;
        remaining[job.id] -= run;

        if (remaining[job.id] === 0) left -= 1;
    }

    return timeline;
}


/* Highest priority level first, Round Robin inside a level. */

function runPriorityRoundRobin(list, quantum) {
    const sorted = [...list].sort(byArrival);
    const remaining = {};
    const turn = {};

    list.forEach((process) => {
        remaining[process.id] = process.burst;
    });

    const timeline = [];
    let time = 0;
    let left = list.length;
    let counter = 0;
    let current = null;
    let used = 0;

    while (left > 0) {
        sorted.forEach((process) => {
            if (process.arrival <= time && turn[process.id] === undefined) {
                turn[process.id] = counter;
                counter += 1;
            }
        });

        /* quantum used up: go to the back of its level */

        if (current && remaining[current.id] > 0 && used >= quantum) {
            turn[current.id] = counter;
            counter += 1;
            current = null;
        }

        const ready = list.filter(
            (process) => process.arrival <= time && remaining[process.id] > 0
        );

        if (ready.length === 0) {
            const next = Math.min(
                ...list
                    .filter((process) => remaining[process.id] > 0)
                    .map((process) => process.arrival)
            );

            timeline.push({ id: IDLE, start: time, end: next });
            time = next;
            current = null;
            continue;
        }

        const best = Math.min(...ready.map((process) => process.priority));
        const level = ready.filter((process) => process.priority === best);

        let job;

        if (
            current &&
            remaining[current.id] > 0 &&
            current.priority === best &&
            used < quantum
        ) {
            job = current;
        } else {
            level.sort((a, b) => turn[a.id] - turn[b.id]);
            job = level[0];
            used = 0;
        }

        current = job;

        timeline.push({ id: job.id, start: time, end: time + 1 });

        remaining[job.id] -= 1;
        used += 1;
        time += 1;

        if (remaining[job.id] === 0) left -= 1;
    }

    return timeline;
}


function mergeSlices(timeline) {
    const merged = [];

    timeline.forEach((slice) => {
        const last = merged[merged.length - 1];

        if (last && last.id === slice.id && last.end === slice.start) {
            last.end = slice.end;
        } else {
            merged.push({ ...slice });
        }
    });

    return merged;
}


function buildResult(key, list, timeline, quantum) {
    const rows = list.map((process) => {
        const mine = timeline.filter((slice) => slice.id === process.id);
        const completion = mine[mine.length - 1].end;
        const turnaround = completion - process.arrival;

        return {
            id: process.id,
            arrival: process.arrival,
            burst: process.burst,
            priority: process.priority,
            queue: process.queue,
            completion,
            turnaround,
            waiting: turnaround - process.burst,
            response: mine[0].start - process.arrival
        };
    });

    const average = (field) =>
        rows.reduce((sum, row) => sum + row[field], 0) / rows.length;

    const totalTime = timeline[timeline.length - 1].end;

    const busyTime = timeline
        .filter((slice) => slice.id !== IDLE)
        .reduce((sum, slice) => sum + (slice.end - slice.start), 0);

    return {
        algorithm: key,
        quantum,
        timeline,
        rows,
        totalTime,
        busyTime,
        utilization: (busyTime / totalTime) * 100,
        avgWaiting: average("waiting"),
        avgTurnaround: average("turnaround"),
        avgResponse: average("response")
    };
}


export function runAlgorithm(key, processes, quantum = 2) {
    const algorithm = getAlgorithm(key) || REGISTRY[0];

    const list = processes.map((process) => ({
        id: String(process.id),
        arrival: process.arrival,
        burst: process.burst,
        priority: process.priority ?? 0,
        queue: process.queue ?? 1
    }));

    let raw;

    if (algorithm.mode === "rr") {
        raw = runRoundRobin(list, quantum);
    } else if (algorithm.mode === "prr") {
        raw = runPriorityRoundRobin(list, quantum);
    } else if (algorithm.mode === "mlq") {
        raw = runMultilevel(list, quantum, false);
    } else if (algorithm.mode === "mlqp") {
        raw = runMultilevel(list, quantum, true);
    } else if (algorithm.mode === "p") {
        raw = runPreemptive(list, RULES[algorithm.key]);
    } else {
        raw = runNonPreemptive(list, RULES[algorithm.key]);
    }

    return buildResult(algorithm.key, list, mergeSlices(raw), quantum);
}


/* Runs every algorithm users are allowed to use */

export function runAll(processes, quantum = 2) {
    return getActiveAlgorithms().map((algorithm) =>
        runAlgorithm(algorithm.key, processes, quantum)
    );
}