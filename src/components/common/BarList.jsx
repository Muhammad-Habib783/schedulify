/* Simple horizontal bars for counts and values. */

export default function BarList({ items, format = (value) => value }) {
    const max = Math.max(...items.map((item) => item.value), 0) || 1;

    return (
        <div className="bar-list">
            {items.map((item) => (
                <div className="bar-row" key={item.label}>
                    <span>{item.label}</span>

                    <div className="bar-track">
                        <div
                            className="bar-fill best"
                            style={{ width: `${(item.value / max) * 100}%` }}
                        />
                    </div>

                    <span className="bar-value">{format(item.value)}</span>
                </div>
            ))}
        </div>
    );
}