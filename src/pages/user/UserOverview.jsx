import { useMemo } from "react";

import { Link } from "react-router-dom";

import { Activity, Clock, Layers, Play, Timer } from "lucide-react";

import StatCard from "../../components/common/StatCard";

import {
    getActiveAlgorithms,
    getAlgorithm,
    getAllAlgorithms,
    isAlgorithmEnabled
} from "../../data/algorithms";

import {
    formatAverage,
    formatDate,
    formatDay,
    getHistory
} from "../../utils/helpers";


export default function UserOverview() {
    const history = useMemo(() => getHistory(), []);

    /* enabled algorithms, plus any the user has already run */

    const counts = getAllAlgorithms()
        .map((algorithm) => ({
            ...algorithm,
            count: history.filter((record) => record.algorithm === algorithm.key).length
        }))
        .filter((item) => item.count > 0 || isAlgorithmEnabled(item.key));

    const maxCount = Math.max(...counts.map((item) => item.count), 1);

    const topUsed =
        history.length > 0
            ? [...counts].sort((a, b) => b.count - a.count)[0]
            : null;

    const bestWaiting =
        history.length > 0
            ? Math.min(...history.map((record) => record.summary.avgWaiting))
            : null;

    const nameOf = (key) => {
        const algorithm = getAlgorithm(key);

        return algorithm ? algorithm.short : key;
    };

    return (
        <>
            {/* STATS */}

            <div className="dash-grid-4">
                <StatCard
                    label="Total Simulations"
                    value={history.length}
                    icon={Layers}
                />
                <StatCard
                    label="Most Used Algorithm"
                    value={topUsed ? topUsed.short : "—"}
                    icon={Activity}
                />
                <StatCard
                    label="Lowest Avg Waiting"
                    value={bestWaiting !== null ? formatAverage(bestWaiting) : "—"}
                    icon={Clock}
                />
                <StatCard
                    label="Last Run"
                    value={history[0] ? formatDay(history[0].createdAt) : "—"}
                    icon={Timer}
                />
            </div>


            {/* RECENT + USAGE */}

            <div className="dash-grid-2">

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Recent Simulations</h3>
                            <p>Your last five runs.</p>
                        </div>

                        <Link to="/dashboard/history" className="pill pill-outline">
                            View All
                        </Link>
                    </div>

                    {history.length === 0 ? (
                        <div className="dash-empty inline">
                            <p>You have not run a simulation yet.</p>

                            <Link to="/dashboard/new" className="pill pill-solid">
                                <Play size={15} />
                                Run Your First
                            </Link>
                        </div>
                    ) : (
                        <div className="table-scroll">
                            <table className="data-table stack-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Algorithm</th>
                                        <th>Avg Waiting</th>
                                        <th>Avg Turnaround</th>
                                        <th />
                                    </tr>
                                </thead>

                                <tbody>
                                    {history.slice(0, 5).map((record) => (
                                        <tr key={record.id}>
                                            <td data-label="Date">{formatDate(record.createdAt)}</td>
                                            <td data-label="Algorithm">{nameOf(record.algorithm)}</td>
                                            <td data-label="Avg Waiting">
                                                {formatAverage(record.summary.avgWaiting)}
                                            </td>
                                            <td data-label="Avg Turnaround">
                                                {formatAverage(record.summary.avgTurnaround)}
                                            </td>
                                            <td data-label="Open">
                                                <div className="row-actions">
                                                    <Link to={`/dashboard/results/${record.id}`}>
                                                        View
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Algorithm Usage</h3>
                            <p>How often you ran each one.</p>
                        </div>
                    </div>

                    {counts.map((item) => (
                        <div className="bar-row usage-row" key={item.key}>
                            <span>{item.short}</span>

                            <div className="bar-track">
                                <div
                                    className="bar-fill best"
                                    style={{ width: `${(item.count / maxCount) * 100}%` }}
                                />
                            </div>

                            <span className="bar-value">{item.count}</span>
                        </div>
                    ))}

                </section>

            </div>


            {/* START A SIMULATION */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Start A Simulation</h3>
                        <p>Each algorithm asks only for its own inputs.</p>
                    </div>
                </div>

                <div className="algo-tiles">
                    {getActiveAlgorithms().map((algorithm) => (
                        <Link
                            key={algorithm.key}
                            to={`/dashboard/new?algo=${algorithm.key}`}
                            className="algo-tile"
                        >
                            <strong>{algorithm.short}</strong>
                            <span>{algorithm.inputs.join(" · ")}</span>
                        </Link>
                    ))}
                </div>

            </section>
        </>
    );
}