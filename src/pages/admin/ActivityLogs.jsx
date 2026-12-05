import { useState } from "react";

import { Search, Trash2 } from "lucide-react";

import { clearLogs, getLogs } from "../../utils/adminData";

import { formatDate } from "../../utils/helpers";


export default function ActivityLogs() {
    const [logs, setLogs] = useState(getLogs);
    const [query, setQuery] = useState("");

    const text = query.trim().toLowerCase();

    const visible = logs.filter((log) =>
        `${log.actor} ${log.action} ${log.detail}`.toLowerCase().includes(text)
    );

    const handleClear = () => {
        if (window.confirm("Delete all activity logs?")) {
            clearLogs();
            setLogs(getLogs());
        }
    };

    return (
        <section className="dash-card">

            <div className="dash-card-head">
                <div>
                    <h3>{logs.length} Log Entries</h3>
                    <p>Newest first. Admin actions are recorded here.</p>
                </div>

                <button
                    type="button"
                    className="pill pill-outline"
                    onClick={handleClear}
                    disabled={logs.length === 0}
                >
                    <Trash2 size={15} />
                    Clear Logs
                </button>
            </div>

            <label className="search-box">
                <Search size={16} />
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search logs"
                    aria-label="Search logs"
                />
            </label>

            <div className="table-scroll">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Actor</th>
                            <th>Action</th>
                            <th>Details</th>
                        </tr>
                    </thead>

                    <tbody>
                        {visible.map((log) => (
                            <tr key={log.id}>
                                <td>{formatDate(log.createdAt)}</td>
                                <td>{log.actor}</td>
                                <td>{log.action}</td>
                                <td>{log.detail || "—"}</td>
                            </tr>
                        ))}

                        {visible.length === 0 && (
                            <tr>
                                <td colSpan={4} className="table-empty">
                                    No log entries.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

        </section>
    );
}