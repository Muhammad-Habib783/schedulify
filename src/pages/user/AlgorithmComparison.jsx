import { useMemo, useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { Play } from "lucide-react";

import GanttChart from "../../components/charts/GanttChart";
import PerformanceChart from "../../components/charts/PerformanceChart";

import { getAlgorithm, runAll } from "../../data/algorithms";

import { formatAverage, formatDate, getHistory } from "../../utils/helpers";


const shortName = (key) => {
    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.short : key;
};

const fullName = (key) => {
    const algorithm = getAlgorithm(key);

    return algorithm ? algorithm.name : key;
};


export default function AlgorithmComparison() {
    const [params, setParams] = useSearchParams();

    const history = useMemo(() => getHistory(), []);

    const selected =
        history.find((record) => record.id === params.get("id")) || history[0];

    const [quantum, setQuantum] = useState(
        selected ? String(selected.quantum) : "2"
    );

    const parsed = Number(quantum);

    const safeQuantum =
        quantum.trim() !== "" && Number.isInteger(parsed) && parsed >= 1
            ? parsed
            : selected
              ? selected.quantum
              : 2;

    const results = useMemo(
        () => (selected ? runAll(selected.processes, safeQuantum) : []),
        [selected, safeQuantum]
    );

    if (!selected) {
        return (
            <section className="dash-card dash-empty">
                <h3>Nothing to compare yet</h3>

                <p>
                    Run a simulation first. Its processes are then run through
                    every available algorithm side by side.
                </p>

                <Link to="/dashboard/new" className="pill pill-solid">
                    <Play size={15} />
                    New Simulation
                </Link>
            </section>
        );
    }

    const lowest = Math.min(...results.map((result) => result.avgWaiting));

    const bestNames = results
        .filter((result) => Math.abs(result.avgWaiting - lowest) < 1e-9)
        .map((result) => shortName(result.algorithm))
        .join(" and ");

    const pick = (event) => {
        const record = history.find((item) => item.id === event.target.value);

        setParams({ id: event.target.value }, { replace: true });

        if (record) {
            setQuantum(String(record.quantum));
        }
    };

    return (
        <>
            {/* CONTROLS */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Same Processes, Every Algorithm</h3>
                        <p>
                            Pick a saved simulation to use its processes. Inputs an
                            algorithm does not need are ignored.
                        </p>
                    </div>
                </div>

                <div className="compare-controls">

                    <label>
                        <span>Simulation</span>

                        <select
                            className="dash-select"
                            value={selected.id}
                            onChange={pick}
                        >
                            {history.map((record) => (
                                <option key={record.id} value={record.id}>
                                    {formatDate(record.createdAt)} ·{" "}
                                    {shortName(record.algorithm)} ·{" "}
                                    {record.processes.length} processes
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Time Quantum</span>

                        <input
                            className="cell-input num"
                            value={quantum}
                            onChange={(event) => setQuantum(event.target.value)}
                            inputMode="numeric"
                            autoComplete="off"
                        />
                    </label>

                </div>

            </section>


            {/* TABLE */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Results</h3>
                        <p>
                            <strong className="strong">{bestNames}</strong> gives
                            the lowest average waiting time on this workload.
                        </p>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Algorithm</th>
                                <th>Avg Waiting</th>
                                <th>Avg Turnaround</th>
                                <th>Avg Response</th>
                                <th>CPU Utilization</th>
                                <th>Total Time</th>
                            </tr>
                        </thead>

                        <tbody>
                            {results.map((result) => (
                                <tr key={result.algorithm}>
                                    <td>{shortName(result.algorithm)}</td>
                                    <td>{formatAverage(result.avgWaiting)}</td>
                                    <td>{formatAverage(result.avgTurnaround)}</td>
                                    <td>{formatAverage(result.avgResponse)}</td>
                                    <td>{Math.round(result.utilization)}%</td>
                                    <td>{result.totalTime}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            </section>


            {/* CHARTS */}

            <div className="dash-grid-2 even">

                <section className="dash-card">
                    <PerformanceChart
                        title="Average Waiting Time"
                        hint="Lower is better."
                        items={results.map((result) => ({
                            label: shortName(result.algorithm),
                            value: result.avgWaiting
                        }))}
                    />
                </section>

                <section className="dash-card">
                    <PerformanceChart
                        title="Average Turnaround Time"
                        hint="Lower is better."
                        items={results.map((result) => ({
                            label: shortName(result.algorithm),
                            value: result.avgTurnaround
                        }))}
                    />
                </section>

            </div>


            {/* GANTT CHARTS */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Gantt Charts</h3>
                        <p>Execution order for each algorithm.</p>
                    </div>
                </div>

                <div className="gantt-stack">
                    {results.map((result) => (
                        <div key={result.algorithm}>
                            <p className="gantt-label">
                                {fullName(result.algorithm)}
                            </p>

                            <GanttChart timeline={result.timeline} />
                        </div>
                    ))}
                </div>

            </section>
        </>
    );
}