import { IDLE } from "../../data/algorithms";

import "../../styles/gantt.css";


const SHADES = [
    "var(--g1)",
    "var(--g2)",
    "var(--g3)",
    "var(--g4)",
    "var(--g5)",
    "var(--g6)"
];

/* All lanes share a fixed area. The row height shrinks so every
   process fits without scrolling, down to a minimum row height. */

const LANES_AREA = 420;
const MIN_ROW = 12;
const MAX_ROW = 46;


/* processes (optional): [{ id, arrival, burst, priority }] for the legend.
   showPriority (optional): add P= to the legend, for priority algorithms. */

export default function GanttChart({
    timeline,
    animate = false,
    processes,
    showPriority = false
}) {
    if (!timeline || timeline.length === 0) return null;

    const total = timeline[timeline.length - 1].end;

    if (total <= 0) return null;

    /* one lane per process, in order of first appearance */

    const order = [];

    timeline.forEach((slice) => {
        if (slice.id !== IDLE && !order.includes(slice.id)) {
            order.push(slice.id);
        }
    });

    const hasIdle = timeline.some((slice) => slice.id === IDLE);

    const lanes = hasIdle ? [...order, IDLE] : order;

    const rowHeight = Math.max(
        MIN_ROW,
        Math.min(MAX_ROW, Math.floor(LANES_AREA / lanes.length))
    );

    /* only a huge number of processes needs a scrollbar */

    const scrolls = lanes.length * MIN_ROW > LANES_AREA;

    const density = rowHeight < 24 ? " dense" : rowHeight < 34 ? " compact" : "";

    /* biggest text a row can hold */

    const maxFont = Math.max(7, Math.min(13, Math.floor(rowHeight * 0.5)));

    const shade = (id) => SHADES[order.indexOf(id) % SHADES.length];

    const laneName = (id) => (id === IDLE ? "Idle" : id);

    /* burst of each process, worked out from the timeline */

    const burstOf = (id) =>
        timeline.reduce(
            (sum, slice) => (slice.id === id ? sum + (slice.end - slice.start) : sum),
            0
        );

    /* text size follows the bar width: a monospace character is about
       0.62em wide, so size = bar width / (characters * 0.62 + padding) */

    const fontFor = (length, text) => {
        const share = (length / total) * 100;
        const em = text.length * 0.62 + 0.8;

        return `max(5px, min(${maxFont}px, calc(${share}cqw / ${em.toFixed(2)})))`;
    };

    /* whole-number ticks, thinned out so they never crowd */

    const step = Math.max(1, Math.ceil(total / 24));
    const ticks = [];

    for (let time = 0; time <= total; time += step) ticks.push(time);

    if (ticks[ticks.length - 1] !== total && total - ticks[ticks.length - 1] >= step / 2) {
        ticks.push(total);
    }

    const left = (time) => `${(time / total) * 100}%`;

    const shift = (time) => {
        if (time === 0) return "translateX(0)";
        if (time === total) return "translateX(-100%)";

        return "translateX(-50%)";
    };

    const chipText = (id) => {
        const info = processes
            ? processes.find((process) => String(process.id) === String(id))
            : null;

        if (!info) return `${id}: BT=${burstOf(id)}`;

        return `${id}: AT=${info.arrival} BT=${info.burst}${
            showPriority && info.priority !== undefined ? ` P=${info.priority}` : ""
        }`;
    };

    return (
        <div
            className={`sw${density}${scrolls ? " scrolls" : ""}`}
            style={{ "--sw-row": `${rowHeight}px` }}
        >

            <div className="sw-chart">

                <div className="sw-body">

                    <div className="sw-labels">
                        {lanes.map((id) => (
                            <div
                                key={id}
                                className={id === IDLE ? "sw-label idle" : "sw-label"}
                                style={id === IDLE ? undefined : { color: shade(id) }}
                            >
                                {laneName(id)}
                            </div>
                        ))}
                    </div>

                    <div className="sw-plot">

                        <div className="sw-grid" aria-hidden="true">
                            {ticks.map((time) => (
                                <span key={time} className="sw-line" style={{ left: left(time) }} />
                            ))}
                        </div>

                        {lanes.map((id) => (
                            <div key={id} className="sw-lane">
                                {timeline.map((slice, index) => {
                                    if (slice.id !== id) return null;

                                    const length = slice.end - slice.start;
                                    const text = `${laneName(id)}(${length})`;

                                    return (
                                        <div
                                            key={`${slice.id}-${index}`}
                                            className={
                                                (id === IDLE ? "sw-bar idle" : "sw-bar") +
                                                (animate ? " is-animated" : "")
                                            }
                                            style={{
                                                left: left(slice.start),
                                                width: left(length),
                                                background: id === IDLE ? undefined : shade(id),
                                                fontSize: fontFor(length, text),
                                                animationDelay: `${Math.min(index * 0.14, 1.6)}s`
                                            }}
                                            title={`${text}: t=${slice.start} to ${slice.end}`}
                                        >
                                            <span>{text}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}

                    </div>

                </div>

                <div className="sw-axis-row">
                    <div />

                    <div className="sw-axis">
                        {ticks.map((time) => (
                            <span
                                key={time}
                                className="sw-tick"
                                style={{ left: left(time), transform: shift(time) }}
                            >
                                {time}
                            </span>
                        ))}
                    </div>
                </div>

            </div>

            <div className="sw-legend">
                {order.map((id) => (
                    <span key={id} className="sw-chip">
                        <i style={{ background: shade(id) }} />
                        {chipText(id)}
                    </span>
                ))}
            </div>

        </div>
    );
}