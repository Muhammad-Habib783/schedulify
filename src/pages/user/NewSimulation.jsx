import { useState } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { Play, Plus, RotateCcw, Trash2 } from "lucide-react";

import {
    MLQ_QUEUES,
    getActiveAlgorithms,
    getAlgorithm,
    runAlgorithm,
    validateInput
} from "../../data/algorithms";

import { DEFAULT_QUANTUM, SAMPLE_PROCESSES } from "../../data/sampleData";

import { getProcessSet, saveSimulation } from "../../utils/helpers";


let uidCounter = 0;

const nextUid = () => {
    uidCounter += 1;
    return uidCounter;
};

const toNumber = (text) => (text.trim() === "" ? NaN : Number(text));

const toRow = (process) => ({
    uid: nextUid(),
    id: process.id,
    arrival: String(process.arrival),
    burst: String(process.burst),
    priority: String(process.priority ?? 1),
    queue: String(process.queue ?? 1)
});

const sampleRows = () => SAMPLE_PROCESSES.map(toRow);

const blankRow = (number) => ({
    uid: nextUid(),
    id: `P${number}`,
    arrival: "0",
    burst: "1",
    priority: "1",
    queue: "1"
});


/* Arrow keys move between boxes like a spreadsheet.
   Boxes are found by their position in the table, so this
   works for any column that is shown. */

function moveFocus(event) {
    const input = event.currentTarget;
    const cell = input.closest("td");
    const row = cell.parentElement;
    const table = row.closest("table");

    const column = Array.from(row.children).indexOf(cell);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    const rowIndex = rows.indexOf(row);

    const inputsOf = (tr) =>
        Array.from(tr.querySelectorAll("input.cell-input"));

    const key = event.key;
    let target = null;

    if (key === "ArrowDown" || key === "Enter") {
        const next = rows[rowIndex + 1];

        if (next) target = next.children[column]?.querySelector("input");
    } else if (key === "ArrowUp") {
        const prev = rows[rowIndex - 1];

        if (prev) target = prev.children[column]?.querySelector("input");
    } else if (key === "ArrowRight") {
        const atEnd =
            input.selectionStart === input.value.length &&
            input.selectionEnd === input.value.length;

        if (!atEnd) return;

        const list = inputsOf(row);
        const position = list.indexOf(input);

        target = list[position + 1] || null;
    } else if (key === "ArrowLeft") {
        const atStart =
            input.selectionStart === 0 && input.selectionEnd === 0;

        if (!atStart) return;

        const list = inputsOf(row);
        const position = list.indexOf(input);

        target = list[position - 1] || null;
    } else {
        return;
    }

    event.preventDefault();

    if (target) {
        target.focus();
        target.select();
    }
}


function Cell({ value, onChange, label, text }) {
    return (
        <input
            className={text ? "cell-input" : "cell-input num"}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={moveFocus}
            onFocus={(event) => event.target.select()}
            aria-label={label}
            inputMode={text ? "text" : "numeric"}
            autoComplete="off"
        />
    );
}


export default function NewSimulation() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    const requested = params.get("algo");

    const activeList = getActiveAlgorithms();

    const [algo, setAlgo] = useState(
        activeList.some((item) => item.key === requested)
            ? requested
            : activeList[0].key
    );

    const [rows, setRows] = useState(() => {
        const saved = params.get("set") ? getProcessSet(params.get("set")) : null;

        return saved && saved.processes.length > 0
            ? saved.processes.map(toRow)
            : sampleRows();
    });

    const [quantum, setQuantum] = useState(String(DEFAULT_QUANTUM));
    const [errors, setErrors] = useState([]);

    const current = getAlgorithm(algo);

    const chooseAlgorithm = (key) => {
        setAlgo(key);
        setErrors([]);
        setParams({ algo: key }, { replace: true });
    };

    const updateCell = (uid, field, value) => {
        setRows(
            rows.map((row) =>
                row.uid === uid ? { ...row, [field]: value } : row
            )
        );
    };

    const addRow = () => {
        const used = new Set(rows.map((row) => row.id.trim()));

        let number = 1;

        while (used.has(`P${number}`)) {
            number += 1;
        }

        setRows([...rows, blankRow(number)]);
    };

    const removeRow = (uid) => {
        if (rows.length > 1) {
            setRows(rows.filter((row) => row.uid !== uid));
        }
    };

    const loadSample = () => {
        setRows(sampleRows());
        setQuantum(String(DEFAULT_QUANTUM));
        setErrors([]);
    };

    const clearAll = () => {
        setRows([blankRow(1)]);
        setErrors([]);
    };

    const handleRun = (event) => {
        event.preventDefault();

        const processes = rows.map((row) => ({
            id: row.id.trim(),
            arrival: toNumber(row.arrival),
            burst: toNumber(row.burst),
            priority: toNumber(row.priority),
            queue: toNumber(row.queue)
        }));

        const quantumValue = toNumber(quantum);

        const problems = validateInput(processes, algo, quantumValue);

        setErrors(problems);

        if (problems.length > 0) return;

        /* unused inputs are stored as safe defaults */

        const clean = processes.map((process) => ({
            ...process,
            priority: Number.isInteger(process.priority) ? process.priority : 0,
            queue: Number.isInteger(process.queue) ? process.queue : 1
        }));

        const safeQuantum =
            Number.isInteger(quantumValue) && quantumValue >= 1
                ? quantumValue
                : DEFAULT_QUANTUM;

        const result = runAlgorithm(algo, clean, safeQuantum);

        const saved = saveSimulation({
            algorithm: algo,
            quantum: safeQuantum,
            processes: clean,
            result
        });

        navigate(`/dashboard/results/${saved.id}`);
    };

    return (
        <form onSubmit={handleRun} noValidate className="new-sim">

            {/* ALGORITHM TABS */}

            <div className="dash-tabs" role="tablist" aria-label="Algorithm">
                {activeList.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={algo === item.key}
                        className="dash-tab"
                        onClick={() => chooseAlgorithm(item.key)}
                    >
                        {item.short}
                    </button>
                ))}
            </div>

            <div className="new-grid">

                {/* PROCESS TABLE */}

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Processes</h3>
                            <p>Enter every process for {current.name}.</p>
                        </div>

                        <div className="dash-actions">
                            <button
                                type="button"
                                className="pill pill-outline"
                                onClick={loadSample}
                            >
                                <RotateCcw size={15} />
                                Load Sample
                            </button>

                            <button
                                type="button"
                                className="pill pill-outline"
                                onClick={clearAll}
                            >
                                Clear
                            </button>
                        </div>
                    </div>

                    <div className="table-scroll">
                        <table className="proc-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Process ID</th>
                                    <th>Arrival Time</th>
                                    <th>Burst Time</th>
                                    {current.usesPriority && <th>Priority</th>}
                                    {current.usesQueue && <th>Queue</th>}
                                    <th aria-label="Remove" />
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((row, index) => (
                                    <tr key={row.uid}>
                                        <td className="proc-index">{index + 1}</td>

                                        <td>
                                            <Cell
                                                text
                                                label={`Process ID, row ${index + 1}`}
                                                value={row.id}
                                                onChange={(value) =>
                                                    updateCell(row.uid, "id", value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <Cell
                                                label={`Arrival time, row ${index + 1}`}
                                                value={row.arrival}
                                                onChange={(value) =>
                                                    updateCell(row.uid, "arrival", value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <Cell
                                                label={`Burst time, row ${index + 1}`}
                                                value={row.burst}
                                                onChange={(value) =>
                                                    updateCell(row.uid, "burst", value)
                                                }
                                            />
                                        </td>

                                        {current.usesPriority && (
                                            <td>
                                                <Cell
                                                    label={`Priority, row ${index + 1}`}
                                                    value={row.priority}
                                                    onChange={(value) =>
                                                        updateCell(row.uid, "priority", value)
                                                    }
                                                />
                                            </td>
                                        )}

                                        {current.usesQueue && (
                                            <td>
                                                <Cell
                                                    label={`Queue, row ${index + 1}`}
                                                    value={row.queue}
                                                    onChange={(value) =>
                                                        updateCell(row.uid, "queue", value)
                                                    }
                                                />
                                            </td>
                                        )}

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
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <button type="button" className="add-row" onClick={addRow}>
                        <Plus size={16} />
                        Add Process
                    </button>

                </section>


                {/* SETTINGS + RUN */}

                <section className="dash-card side-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>{current.short}</h3>
                            <p>{current.preemptive ? "Preemptive" : "Non preemptive"}</p>
                        </div>
                    </div>

                    <p className="side-rule">{current.rule}</p>

                    <p className="dash-section-label flush">Inputs needed</p>

                    <ul className="need-list">
                        {current.inputs.map((input) => (
                            <li key={input}>{input}</li>
                        ))}
                    </ul>

                    {current.usesQuantum && (
                        <label className="quantum-field">
                            <span>
                                {current.usesQueue
                                    ? "Time Quantum (Queue 1)"
                                    : "Time Quantum"}
                            </span>

                            <input
                                className="cell-input num"
                                value={quantum}
                                onChange={(event) => setQuantum(event.target.value)}
                                inputMode="numeric"
                                autoComplete="off"
                            />
                        </label>
                    )}

                    {current.usesPriority && (
                        <p className="side-hint">
                            A smaller priority number means a higher priority.
                        </p>
                    )}

                    {current.usesQueue && (
                        <p className="side-hint">
                            Queue is a whole number from 1 to {MLQ_QUEUES}. Queue 1
                            is the highest and uses Round Robin with the time
                            quantum. Queues 2 and 3 use FCFS.
                        </p>
                    )}

                    {errors.length > 0 && (
                        <div className="dash-errors" role="alert">
                            <strong>Fix these before running:</strong>

                            <ul>
                                {errors.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <button type="submit" className="pill pill-solid run-button">
                        <Play size={16} />
                        Run {current.short}
                    </button>

                </section>

            </div>

        </form>
    );
}