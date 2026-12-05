import { useState } from "react";

import { Link } from "react-router-dom";

import { Play, Trash2 } from "lucide-react";

import { getAlgorithm } from "../../data/algorithms";

import {
    clearHistory,
    deleteSimulation,
    formatAverage,
    formatDate,
    getHistory
} from "../../utils/helpers";


const shortName = (key) => {
    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.short : key;
};


export default function SimulationHistory() {
    const [history, setHistory] = useState(getHistory);

    const remove = (id) => {
        deleteSimulation(id);
        setHistory(getHistory());
    };

    const removeAll = () => {
        if (window.confirm("Delete all saved simulations?")) {
            clearHistory();
            setHistory([]);
        }
    };

    if (history.length === 0) {
        return (
            <section className="dash-card dash-empty">
                <h3>No saved simulations</h3>

                <p>Every simulation you run is saved here automatically.</p>

                <Link to="/dashboard/new" className="pill pill-solid">
                    <Play size={15} />
                    New Simulation
                </Link>
            </section>
        );
    }

    return (
        <section className="dash-card">

            <div className="dash-card-head">
                <div>
                    <h3>{history.length} Saved Simulations</h3>
                    <p>Newest first.</p>
                </div>

                <button
                    type="button"
                    className="pill pill-outline"
                    onClick={removeAll}
                >
                    <Trash2 size={15} />
                    Clear All
                </button>
            </div>

            <div className="table-scroll">
                <table className="data-table stack-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Algorithm</th>
                            <th>Processes</th>
                            <th>Avg Waiting</th>
                            <th>Avg Turnaround</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {history.map((record) => (
                            <tr key={record.id}>
                                <td data-label="Date">{formatDate(record.createdAt)}</td>
                                <td data-label="Algorithm">{shortName(record.algorithm)}</td>
                                <td data-label="Processes">{record.processes.length}</td>
                                <td data-label="Avg Waiting">
                                    {formatAverage(record.summary.avgWaiting)}
                                </td>
                                <td data-label="Avg Turnaround">
                                    {formatAverage(record.summary.avgTurnaround)}
                                </td>

                                <td data-label="Actions">
                                    <div className="row-actions">
                                        <Link to={`/dashboard/results/${record.id}`}>
                                            View
                                        </Link>

                                        <Link to={`/dashboard/compare?id=${record.id}`}>
                                            Compare
                                        </Link>

                                        <button
                                            type="button"
                                            className="icon-button"
                                            onClick={() => remove(record.id)}
                                            aria-label="Delete simulation"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </section>
    );
}