import { useState } from "react";

import { Download, Search } from "lucide-react";

import { getAlgorithm, getAllAlgorithms } from "../../data/algorithms";

import {
    deleteAdminSimulation,
    getAllSimulations
} from "../../utils/adminData";

import { formatAverage, formatDate } from "../../utils/helpers";


const shortName = (key) => {
    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.short : key;
};


function downloadCsv(sims) {
    const header = [
        "Date",
        "User",
        "Algorithm",
        "Processes",
        "Avg Waiting",
        "Avg Turnaround"
    ];

    const lines = sims.map((sim) =>
        [
            new Date(sim.createdAt).toISOString(),
            `"${sim.userName.replace(/"/g, '""')}"`,
            `"${shortName(sim.algorithm).replace(/"/g, '""')}"`,
            sim.processCount,
            formatAverage(sim.avgWaiting),
            formatAverage(sim.avgTurnaround)
        ].join(",")
    );

    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
        type: "text/csv;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "schedulify-simulations.csv";
    link.click();

    URL.revokeObjectURL(url);
}


export default function SimulationManagement() {
    const [sims, setSims] = useState(getAllSimulations);
    const [query, setQuery] = useState("");
    const [algo, setAlgo] = useState("all");

    const visible = sims.filter(
        (sim) =>
            (algo === "all" || sim.algorithm === algo) &&
            sim.userName.toLowerCase().includes(query.trim().toLowerCase())
    );

    const remove = (sim) => {
        if (window.confirm("Delete this simulation?")) {
            deleteAdminSimulation(sim);
            setSims(getAllSimulations());
        }
    };

    return (
        <section className="dash-card">

            <div className="dash-card-head">
                <div>
                    <h3>{sims.length} Simulations</h3>
                    <p>Every simulation run by every user</p>
                </div>

                <button
                    type="button"
                    className="pill pill-outline"
                    onClick={() => downloadCsv(visible)}
                    disabled={visible.length === 0}
                >
                    <Download size={15} />
                    Export CSV
                </button>
            </div>

            <div className="filter-row">
                <label className="search-box">
                    <Search size={16} />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search by user"
                        aria-label="Search simulations by user"
                    />
                </label>

                <select
                    className="dash-select"
                    value={algo}
                    onChange={(event) => setAlgo(event.target.value)}
                    aria-label="Filter by algorithm"
                >
                    <option value="all">All algorithms</option>

                    {getAllAlgorithms().map((algorithm) => (
                        <option key={algorithm.key} value={algorithm.key}>
                            {algorithm.short}
                        </option>
                    ))}
                </select>
            </div>

            <div className="table-scroll">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>User</th>
                            <th>Algorithm</th>
                            <th>Processes</th>
                            <th>Avg Waiting</th>
                            <th>Avg Turnaround</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {visible.map((sim) => (
                            <tr key={`${sim.ownerId}-${sim.id}`}>
                                <td>{formatDate(sim.createdAt)}</td>
                                <td>{sim.userName}</td>
                                <td>{shortName(sim.algorithm)}</td>
                                <td>{sim.processCount}</td>
                                <td>{formatAverage(sim.avgWaiting)}</td>
                                <td>{formatAverage(sim.avgTurnaround)}</td>
                                <td>
                                    <div className="row-actions">
                                        <button
                                            type="button"
                                            className="link-button danger"
                                            onClick={() => remove(sim)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {visible.length === 0 && (
                            <tr>
                                <td colSpan={7} className="table-empty">
                                    No simulations yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

        </section>
    );
}