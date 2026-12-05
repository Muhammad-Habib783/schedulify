import { useMemo, useState } from "react";

import {
    getAllAlgorithms,
    isAlgorithmEnabled,
    setAlgorithmEnabled
} from "../../data/algorithms";

import {
    addLog,
    getAlgorithmStats,
    getAllSimulations
} from "../../utils/adminData";

import { formatAverage } from "../../utils/helpers";


const FILTERS = [
    { key: "all", label: "All" },
    { key: "enabled", label: "Enabled" },
    { key: "available", label: "Available" }
];

const GROUPS = [
    { preemptive: false, title: "Non-preemptive" },
    { preemptive: true, title: "Preemptive" }
];


export default function AlgorithmManagement() {
    const [version, setVersion] = useState(0);
    const [filter, setFilter] = useState("all");
    const [notice, setNotice] = useState("");

    /* read again after every change */

    const algorithms = getAllAlgorithms();

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const stats = useMemo(() => getAlgorithmStats(getAllSimulations()), [version]);

    const enabledCount = algorithms.filter((item) =>
        isAlgorithmEnabled(item.key)
    ).length;

    const toggle = (algorithm, enabled) => {
        const problem = setAlgorithmEnabled(algorithm.key, enabled);

        setNotice(problem || "");

        if (!problem) {
            addLog(
                enabled ? "Enabled algorithm" : "Disabled algorithm",
                algorithm.name
            );
        }

        setVersion(version + 1);
    };

    const matches = (algorithm) => {
        const enabled = isAlgorithmEnabled(algorithm.key);

        if (filter === "enabled") return enabled;
        if (filter === "available") return !enabled;

        return true;
    };

    return (
        <section className="dash-card">

            <div className="dash-card-head">
                <div>
                    <h3>
                        {enabledCount} Of {algorithms.length} Algorithms Enabled
                    </h3>
                    <p>
                        The library is built in. Switch an algorithm on to make
                        it appear for users, or off to hide it.
                    </p>
                </div>
            </div>

            <div className="dash-tabs three-up" role="tablist" aria-label="Filter algorithms">
                {FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={filter === item.key}
                        className="dash-tab"
                        onClick={() => setFilter(item.key)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {notice && (
                <p className="form-error form-gap" role="alert">
                    {notice}
                </p>
            )}

            {GROUPS.map((group) => {
                const items = algorithms.filter(
                    (algorithm) =>
                        algorithm.preemptive === group.preemptive &&
                        matches(algorithm)
                );

                if (items.length === 0) return null;

                return (
                    <div className="algo-group" key={group.title}>

                        <p className="dash-section-label flush">{group.title}</p>

                        <div className="algo-detail-grid">
                            {items.map((algorithm) => {
                                const enabled = isAlgorithmEnabled(algorithm.key);
                                const stat = stats.find(
                                    (item) => item.key === algorithm.key
                                );

                                return (
                                    <article className="algo-detail" key={algorithm.key}>

                                        <div className="algo-detail-head">
                                            <div>
                                                <h4>{algorithm.name}</h4>
                                                <span className="algo-short">
                                                    {algorithm.short}
                                                    {algorithm.defaultEnabled
                                                        ? " · built in"
                                                        : " · library"}
                                                </span>
                                            </div>

                                            <label className="switch">
                                                <input
                                                    type="checkbox"
                                                    checked={enabled}
                                                    onChange={(event) =>
                                                        toggle(algorithm, event.target.checked)
                                                    }
                                                    aria-label={`Enable ${algorithm.name}`}
                                                />
                                                <span />
                                            </label>
                                        </div>

                                        <p className="algo-rule">{algorithm.rule}</p>

                                        <div className="set-chips">
                                            {algorithm.inputs.map((input) => (
                                                <span key={input}>{input}</span>
                                            ))}
                                        </div>

                                        <div className="mini-stats">
                                            <div>
                                                <strong>{stat ? stat.count : 0}</strong>
                                                <span>Runs</span>
                                            </div>

                                            <div>
                                                <strong>
                                                    {stat && stat.count
                                                        ? formatAverage(stat.avgWaiting)
                                                        : "0.00"}
                                                </strong>
                                                <span>Avg waiting</span>
                                            </div>

                                            <div>
                                                <strong>
                                                    {stat && stat.count
                                                        ? formatAverage(stat.avgTurnaround)
                                                        : "0.00"}
                                                </strong>
                                                <span>Avg turnaround</span>
                                            </div>
                                        </div>

                                        <span className={enabled ? "status active" : "status blocked"}>
                                            {enabled ? "Enabled" : "Disabled"}
                                        </span>

                                    </article>
                                );
                            })}
                        </div>

                    </div>
                );
            })}

        </section>
    );
}