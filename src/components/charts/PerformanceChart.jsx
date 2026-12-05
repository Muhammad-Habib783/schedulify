import { formatAverage } from "../../utils/helpers";

import "../../styles/performance.css";


/* A round axis step (1, 2, 2.5, 5 times a power of ten) */

function niceStep(max) {
    const raw = max / 4;
    const power = Math.pow(10, Math.floor(Math.log10(raw)));

    const choice = [1, 2, 2.5, 5, 10].find((m) => m * power >= raw);

    return choice * power;
}


/* Horizontal bars on a shared axis. The best value (lowest by default)
   is highlighted and tagged. */

export default function PerformanceChart({
    title,
    hint,
    items,
    lowerIsBetter = true
}) {
    if (!items || items.length === 0) return null;

    const values = items.map((item) => item.value);
    const max = Math.max(...values, 0) || 1;

    const best = lowerIsBetter ? Math.min(...values) : Math.max(...values);

    /* the axis goes a little past the longest bar, so its value
       always has room to sit outside the bar */

    const step = niceStep(max);
    const top = Math.ceil((max * 1.15) / step) * step;

    const ticks = [];

    for (let value = 0; value <= top + 1e-9; value += step) ticks.push(value);

    const pct = (value) => `${(value / top) * 100}%`;

    const tickLabel = (value) =>
        Number.isInteger(value) ? String(value) : value.toFixed(1);

    return (
        <div className="pc">

            <h4>{title}</h4>
            {hint && <p>{hint}</p>}

            <div className="pc-chart">

                {/* algorithm names */}

                <div className="pc-names">
                    {items.map((item) => (
                        <div key={item.label} className="pc-name" title={item.label}>
                            {item.label}
                        </div>
                    ))}
                </div>

                {/* grid, bars and axis */}

                <div className="pc-plot">

                    <div className="pc-grid" aria-hidden="true">
                        {ticks.map((value) => (
                            <span key={value} className="pc-line" style={{ left: pct(value) }} />
                        ))}
                    </div>

                    {items.map((item, index) => {
                        const isBest = Math.abs(item.value - best) < 1e-9;
                        const width = (item.value / top) * 100;

                        /* fallback: a very long bar prints its value inside,
                           at the bar's own end */

                        const inside = width > 90;

                        return (
                            <div key={item.label} className="pc-row">
                                <div
                                    className={isBest ? "pc-bar best" : "pc-bar"}
                                    style={{
                                        width: `${width}%`,
                                        animationDelay: `${index * 0.04}s`
                                    }}
                                />

                                <span
                                    className={
                                        (inside ? "pc-value in" : "pc-value") +
                                        (isBest ? " best" : "")
                                    }
                                    style={
                                        inside
                                            ? { right: `${100 - width}%` }
                                            : { left: `${width}%` }
                                    }
                                >
                                    {formatAverage(item.value)}
                                    {isBest && <em>Best</em>}
                                </span>
                            </div>
                        );
                    })}

                    <div className="pc-axis">
                        {ticks.map((value) => (
                            <span
                                key={value}
                                className="pc-tick"
                                style={{
                                    left: pct(value),
                                    transform:
                                        value === 0
                                            ? "translateX(0)"
                                            : value >= top
                                              ? "translateX(-100%)"
                                              : "translateX(-50%)"
                                }}
                            >
                                {tickLabel(value)}
                            </span>
                        ))}
                    </div>

                </div>

            </div>

        </div>
    );
}