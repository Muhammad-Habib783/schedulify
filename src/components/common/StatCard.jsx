export default function StatCard({ label, value, unit, icon: Icon }) {
    return (
        <article className="dash-card dash-stat">

            <div className="dash-stat-top">
                <span>{label}</span>

                {Icon && (
                    <span className="dash-stat-icon">
                        <Icon size={16} />
                    </span>
                )}
            </div>

            <strong>
                {value}
                {unit && <small>{unit}</small>}
            </strong>

        </article>
    );
}