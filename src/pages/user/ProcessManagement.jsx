import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { Pencil, Play, Plus, Trash2 } from "lucide-react";

import { MLQ_QUEUES, validateInput } from "../../data/algorithms";

import { SAMPLE_PROCESSES } from "../../data/sampleData";

import {
    deleteProcessSet,
    formatDate,
    getProcessSets,
    saveProcessSet
} from "../../utils/helpers";


let uidCounter = 0;

const nextUid = () => {
    uidCounter += 1;
    return uidCounter;
};

const toNumber = (text) => (text.trim() === "" ? NaN : Number(text));

/* older saved sets have no queue, so they default to queue 1 */

const toRows = (processes) =>
    processes.map((process) => ({
        uid: nextUid(),
        id: process.id,
        arrival: String(process.arrival),
        burst: String(process.burst),
        priority: String(process.priority ?? 1),
        queue: String(process.queue ?? 1)
    }));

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


export default function ProcessManagement() {
    const navigate = useNavigate();

    const [sets, setSets] = useState(getProcessSets);
    const [editor, setEditor] = useState(null);
    const [errors, setErrors] = useState([]);

    const openNew = (fromSample = false) => {
        setErrors([]);
        setEditor({
            setId: null,
            name: "",
            rows: fromSample ? toRows(SAMPLE_PROCESSES) : [blankRow(1)]
        });
    };

    const openEdit = (set) => {
        setErrors([]);
        setEditor({
            setId: set.id,
            name: set.name,
            rows: toRows(set.processes)
        });
    };

    const closeEditor = () => {
        setEditor(null);
        setErrors([]);
    };

    const updateCell = (uid, field, value) => {
        setEditor({
            ...editor,
            rows: editor.rows.map((row) =>
                row.uid === uid ? { ...row, [field]: value } : row
            )
        });
    };

    const addRow = () => {
        const used = new Set(editor.rows.map((row) => row.id.trim()));

        let number = 1;

        while (used.has(`P${number}`)) {
            number += 1;
        }

        setEditor({ ...editor, rows: [...editor.rows, blankRow(number)] });
    };

    const removeRow = (uid) => {
        if (editor.rows.length > 1) {
            setEditor({
                ...editor,
                rows: editor.rows.filter((row) => row.uid !== uid)
            });
        }
    };

    const handleSave = (event) => {
        event.preventDefault();

        const name = editor.name.trim();

        const processes = editor.rows.map((row) => ({
            id: row.id.trim(),
            arrival: toNumber(row.arrival),
            burst: toNumber(row.burst),
            priority: toNumber(row.priority),
            queue: toNumber(row.queue)
        }));

        /* "priority" checks id, arrival, burst and priority */

        const problems = validateInput(processes, "priority", 1);

        /* queue is checked here, because a set can hold every input */

        processes.forEach((process, index) => {
            const label = process.id || `Row ${index + 1}`;

            if (
                !Number.isInteger(process.queue) ||
                process.queue < 1 ||
                process.queue > MLQ_QUEUES
            ) {
                problems.push(
                    `${label}: queue must be a whole number from 1 to ${MLQ_QUEUES}.`
                );
            }
        });

        if (!name) {
            problems.unshift("Enter a name for this set.");
        }

        setErrors(problems);

        if (problems.length > 0) return;

        saveProcessSet({ id: editor.setId, name, processes });

        setSets(getProcessSets());
        closeEditor();
    };

    const handleDelete = (set) => {
        if (window.confirm(`Delete "${set.name}"?`)) {
            deleteProcessSet(set.id);
            setSets(getProcessSets());
        }
    };

    const useSet = (set) => {
        navigate(`/dashboard/new?set=${set.id}`);
    };

    return (
        <>
            {/* EDITOR */}

            {editor && (
                <form className="dash-card" onSubmit={handleSave} noValidate>

                    <div className="dash-card-head">
                        <div>
                            <h3>{editor.setId ? "Edit Process Set" : "New Process Set"}</h3>
                            <p>
                                Each algorithm uses only the inputs it needs.
                                Priority: a smaller number is higher. Queue: 1 to{" "}
                                {MLQ_QUEUES}, where 1 is the highest.
                            </p>
                        </div>
                    </div>

                    <label className="form-field">
                        <span>Set Name</span>

                        <input
                            className="cell-input plain"
                            value={editor.name}
                            onChange={(event) =>
                                setEditor({ ...editor, name: event.target.value })
                            }
                            placeholder="For example: Lab 3 workload"
                            maxLength={40}
                            autoComplete="off"
                        />
                    </label>

                    <div className="table-scroll editor-table">
                        <table className="proc-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Process ID</th>
                                    <th>Arrival Time</th>
                                    <th>Burst Time</th>
                                    <th>Priority</th>
                                    <th>Queue</th>
                                    <th aria-label="Remove" />
                                </tr>
                            </thead>

                            <tbody>
                                {editor.rows.map((row, index) => (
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

                                        <td>
                                            <Cell
                                                label={`Priority, row ${index + 1}`}
                                                value={row.priority}
                                                onChange={(value) =>
                                                    updateCell(row.uid, "priority", value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <Cell
                                                label={`Queue, row ${index + 1}`}
                                                value={row.queue}
                                                onChange={(value) =>
                                                    updateCell(row.uid, "queue", value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="icon-button"
                                                onClick={() => removeRow(row.uid)}
                                                disabled={editor.rows.length === 1}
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

                    {errors.length > 0 && (
                        <div className="dash-errors form-gap" role="alert">
                            <strong>Fix these before saving:</strong>

                            <ul>
                                {errors.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="dash-actions form-gap">
                        <button type="submit" className="pill pill-solid">
                            Save Set
                        </button>

                        <button
                            type="button"
                            className="pill pill-outline"
                            onClick={closeEditor}
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            )}


            {/* SAVED SETS */}

            {sets.length === 0 && !editor ? (
                <section className="dash-card dash-empty">
                    <h3>No saved process sets</h3>

                    <p>
                        Save a list of processes once, then load it into any
                        algorithm without typing it again.
                    </p>

                    <div className="dash-actions center">
                        <button
                            type="button"
                            className="pill pill-solid"
                            onClick={() => openNew(false)}
                        >
                            <Plus size={15} />
                            New Set
                        </button>

                        <button
                            type="button"
                            className="pill pill-outline"
                            onClick={() => openNew(true)}
                        >
                            Start From Sample
                        </button>
                    </div>
                </section>
            ) : (
                sets.length > 0 && (
                    <section className="dash-card">

                        <div className="dash-card-head">
                            <div>
                                <h3>{sets.length} Saved Sets</h3>
                                <p>Use a set to fill the New Simulation form.</p>
                            </div>

                            <div className="dash-actions">
                                <button
                                    type="button"
                                    className="pill pill-outline"
                                    onClick={() => openNew(true)}
                                >
                                    Start From Sample
                                </button>

                                <button
                                    type="button"
                                    className="pill pill-solid"
                                    onClick={() => openNew(false)}
                                >
                                    <Plus size={15} />
                                    New Set
                                </button>
                            </div>
                        </div>

                        <div className="sets-grid">
                            {sets.map((set) => (
                                <article className="set-card" key={set.id}>

                                    <div>
                                        <h4>{set.name}</h4>

                                        <p className="set-meta">
                                            {set.processes.length} processes ·{" "}
                                            {formatDate(set.updatedAt)}
                                        </p>
                                    </div>

                                    <div className="set-chips">
                                        {set.processes.slice(0, 8).map((process) => (
                                            <span key={process.id}>{process.id}</span>
                                        ))}

                                        {set.processes.length > 8 && (
                                            <span>+{set.processes.length - 8}</span>
                                        )}
                                    </div>

                                    <div className="set-actions">
                                        <button
                                            type="button"
                                            className="pill pill-solid"
                                            onClick={() => useSet(set)}
                                        >
                                            <Play size={14} />
                                            Use
                                        </button>

                                        <button
                                            type="button"
                                            className="pill pill-outline"
                                            onClick={() => openEdit(set)}
                                        >
                                            <Pencil size={14} />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="icon-button"
                                            onClick={() => handleDelete(set)}
                                            aria-label={`Delete ${set.name}`}
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>

                                </article>
                            ))}
                        </div>

                    </section>
                )
            )}
        </>
    );
}