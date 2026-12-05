import { useMemo, useState } from "react";

import { Link, useParams } from "react-router-dom";

import {
    Activity,
    BarChart3,
    Clock,
    GitCompareArrows,
    Play,
    RotateCcw,
    Timer
} from "lucide-react";

import GanttChart from "../../components/charts/GanttChart";
import StatCard from "../../components/common/StatCard";

import { IDLE, getAlgorithm, runAlgorithm } from "../../data/algorithms";

import {
    formatAverage,
    formatDate,
    getHistory,
    getSimulation
} from "../../utils/helpers";


export default function SimulationResults() {
    const { id } = useParams();

    const record = useMemo(
        () => (id ? getSimulation(id) : getHistory()[0] || null),
        [id]
    );

    const algorithm = record ? getAlgorithm(record.algorithm) : null;

    const result = useMemo(
        () =>
            record && algorithm
                ? runAlgorithm(record.algorithm, record.processes, record.quantum)
                : null,
        [record, algorithm]
    );

    const [replayKey, setReplayKey] = useState(0);

    if (!record || !algorithm || !result) {
        return (
            <section className="dash-card dash-empty">
                <h3>{id ? "Simulation not found" : "No results yet"}</h3>

                <p>
                    {id
                        ? "This simulation is no longer available."
                        : "Run a simulation and its Gantt chart and metrics will appear here."}
                </p>

                <Link to="/dashboard/new" className="pill pill-solid">
                    <Play size={15} />
                    New Simulation
                </Link>
            </section>
        );
    }

    const order = result.timeline
        .filter((slice) => slice.id !== IDLE)
        .map((slice) => slice.id)
        .join("  →  ");

    return (
        <>
            {/* SUMMARY */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>{algorithm.name}</h3>
                        <p>
                            {formatDate(record.createdAt)}
                            {algorithm.usesQuantum && ` · Quantum ${record.quantum}`}
                            {` · ${record.processes.length} processes`}
                        </p>
                    </div>

                    <div className="dash-actions">
                        <Link
                            to={`/dashboard/compare?id=${record.id}`}
                            className="pill pill-outline"
                        >
                            <GitCompareArrows size={15} />
                            Compare All
                        </Link>

                        <Link
                            to={`/dashboard/new?algo=${record.algorithm}`}
                            className="pill pill-outline"
                        >
                            Run Again
                        </Link>
                    </div>
                </div>

                <p className="side-rule">{algorithm.rule}</p>

            </section>


            {/* METRICS */}

            <div className="dash-grid-4">
                <StatCard
                    label="Average Waiting Time"
                    value={formatAverage(result.avgWaiting)}
                    icon={Clock}
                />
                <StatCard
                    label="Average Turnaround Time"
                    value={formatAverage(result.avgTurnaround)}
                    icon={Timer}
                />
                <StatCard
                    label="Average Response Time"
                    value={formatAverage(result.avgResponse)}
                    icon={Activity}
                />
                <StatCard
                    label="CPU Utilization"
                    value={Math.round(result.utilization)}
                    unit="%"
                    icon={BarChart3}
                />
            </div>


            {/* GANTT */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Gantt Chart</h3>
                        <p>Total time: {result.totalTime} units</p>
                    </div>

                    <button
                        type="button"
                        className="pill pill-outline"
                        onClick={() => setReplayKey(replayKey + 1)}
                    >
                        <RotateCcw size={15} />
                        Replay
                    </button>
                </div>

                <GanttChart key={replayKey} timeline={result.timeline} animate />

                <p className="side-hint order-line">
                    Execution order: {order}
                </p>

            </section>


            {/* PER PROCESS TABLE */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Process Metrics</h3>
                        <p>Turnaround = Completion − Arrival. Waiting = Turnaround − Burst.</p>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Process</th>
                                <th>Arrival</th>
                                <th>Burst</th>
                                {algorithm.usesPriority && <th>Priority</th>}
                                {algorithm.usesQueue && <th>Queue</th>}
                                <th>Completion</th>
                                <th>Turnaround</th>
                                <th>Waiting</th>
                                <th>Response</th>
                            </tr>
                        </thead>

                        <tbody>
                            {result.rows.map((row) => (
                                <tr key={row.id}>
                                    <td>{row.id}</td>
                                    <td>{row.arrival}</td>
                                    <td>{row.burst}</td>
                                    {algorithm.usesPriority && <td>{row.priority}</td>}
                                    {algorithm.usesQueue && <td>{row.queue}</td>}
                                    <td>{row.completion}</td>
                                    <td>{row.turnaround}</td>
                                    <td>{row.waiting}</td>
                                    <td>{row.response}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            </section>
        </>
    );
}