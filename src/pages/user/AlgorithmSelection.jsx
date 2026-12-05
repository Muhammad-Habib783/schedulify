import { Link } from "react-router-dom";

import { Play } from "lucide-react";

import { getActiveAlgorithms } from "../../data/algorithms";


/* Reference text per algorithm key. */

const DETAILS = {
    fcfs: {
        tieBreak: "Arrival time, then Process ID.",
        bestFor: "Simple batch work where arrival order is the fair order.",
        watchOut: "One long process at the front delays every short one behind it (the convoy effect)."
    },
    sjf: {
        tieBreak: "Burst time, then arrival time, then Process ID.",
        bestFor: "Keeping the average waiting time low when burst times are known.",
        watchOut: "Long processes can starve while shorter ones keep arriving."
    },
    priority: {
        tieBreak: "Priority number, then arrival time, then Process ID.",
        bestFor: "Workloads where some processes are clearly more important.",
        watchOut: "Low priority processes can starve. A smaller number means a higher priority."
    },
    mlq: {
        tieBreak: "Queue 1 first (Round Robin), then queues 2 and 3 in arrival order.",
        bestFor: "Systems that separate interactive work from batch work.",
        watchOut: "Lower queues can starve. A started lower queue process is never interrupted."
    },
    srtf: {
        tieBreak: "Least time remaining, then arrival time, then Process ID.",
        bestFor: "The lowest average waiting time of the simple rules.",
        watchOut: "Long processes can starve, and it switches often."
    },
    pps: {
        tieBreak: "Priority number, then arrival time, then Process ID.",
        bestFor: "Urgent processes that must start the moment they arrive.",
        watchOut: "Low priority processes can starve."
    },
    mlqp: {
        tieBreak: "Queue 1 first (Round Robin), then queues 2 and 3 in arrival order.",
        bestFor: "Systems where interactive work must beat batch work immediately.",
        watchOut: "Lower queues can starve while higher queues stay busy."
    },
    rr: {
        tieBreak: "Arrival time, then Process ID. A new arrival queues before a preempted process at the same instant.",
        bestFor: "Time sharing, where every process should get the CPU quickly.",
        watchOut: "A very small quantum means many switches. A very large one behaves like FCFS."
    },
    ljf: {
        tieBreak: "Longest burst time, then arrival time, then Process ID.",
        bestFor: "Comparing against SJF to see the cost of running long jobs first.",
        watchOut: "Short processes can wait a long time behind long ones."
    },
    lrtf: {
        tieBreak: "Most time remaining, then arrival time, then Process ID.",
        bestFor: "Studying the opposite of SRTF.",
        watchOut: "Average waiting time is usually high."
    },
    hrrn: {
        tieBreak: "Highest (waiting + burst) / burst, then arrival time, then Process ID.",
        bestFor: "Balancing short jobs against long waiting ones.",
        watchOut: "The ratio must be recalculated at every decision."
    },
    hrrnp: {
        tieBreak: "Highest response ratio every time unit, then arrival time, then Process ID.",
        bestFor: "Fairness with quick reaction to long waits.",
        watchOut: "Switches often."
    },
    prr: {
        tieBreak: "Priority number first, then Round Robin order inside the same priority.",
        bestFor: "Mixed workloads with several processes at each priority.",
        watchOut: "Lower priority levels can starve."
    }
};

const FALLBACK = {
    tieBreak: "Arrival time, then Process ID.",
    bestFor: "See the rule above.",
    watchOut: "Test it on your own workload."
};

const FORMULAS = [
    { name: "Completion Time (CT)", text: "The time at which a process finishes." },
    { name: "Turnaround Time (TAT)", text: "TAT = CT − Arrival Time" },
    { name: "Waiting Time (WT)", text: "WT = TAT − Burst Time" },
    { name: "Response Time (RT)", text: "RT = First CPU Start − Arrival Time" }
];


export default function AlgorithmSelection() {
    return (
        <>
            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Choose An Algorithm</h3>
                        <p>
                            Each algorithm asks only for the inputs it needs.
                            Pick one to open the simulation form with it selected.
                        </p>
                    </div>
                </div>

                <div className="algo-detail-grid">
                    {getActiveAlgorithms().map((algorithm) => {
                        const detail = DETAILS[algorithm.key] || FALLBACK;

                        return (
                            <article className="algo-detail" key={algorithm.key}>

                                <div className="algo-detail-head">
                                    <div>
                                        <h4>{algorithm.name}</h4>
                                        <span className="algo-short">{algorithm.short}</span>
                                    </div>

                                    <span className="tag">
                                        {algorithm.preemptive
                                            ? "Preemptive"
                                            : "Non preemptive"}
                                    </span>
                                </div>

                                <p className="algo-rule">{algorithm.rule}</p>

                                <dl className="detail-list">
                                    <div>
                                        <dt>Inputs</dt>
                                        <dd>
                                            <span className="set-chips">
                                                {algorithm.inputs.map((input) => (
                                                    <span key={input}>{input}</span>
                                                ))}
                                            </span>
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>Tie-break</dt>
                                        <dd>{detail.tieBreak}</dd>
                                    </div>

                                    <div>
                                        <dt>Best for</dt>
                                        <dd>{detail.bestFor}</dd>
                                    </div>

                                    <div>
                                        <dt>Watch out for</dt>
                                        <dd>{detail.watchOut}</dd>
                                    </div>
                                </dl>

                                <Link
                                    to={`/dashboard/new?algo=${algorithm.key}`}
                                    className="pill pill-solid"
                                >
                                    <Play size={14} />
                                    Use {algorithm.short}
                                </Link>

                            </article>
                        );
                    })}
                </div>

            </section>


            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Metrics Explained</h3>
                        <p>How every result in the simulator is calculated.</p>
                    </div>
                </div>

                <div className="formula-grid">
                    {FORMULAS.map((formula) => (
                        <div className="formula" key={formula.name}>
                            <strong>{formula.name}</strong>
                            <span>{formula.text}</span>
                        </div>
                    ))}
                </div>

                <p className="side-hint formula-note">
                    Averages are the total of each value divided by the number
                    of processes. Context switch time is assumed to be zero and
                    the simulator models a single CPU core.
                </p>

            </section>
        </>
    );
}