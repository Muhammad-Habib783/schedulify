import { useMemo } from "react";

import { Activity, Clock, Play, Timer } from "lucide-react";

import BarList from "../../components/common/BarList";
import PerformanceChart from "../../components/charts/PerformanceChart";
import StatCard from "../../components/common/StatCard";

import { isAlgorithmEnabled } from "../../data/algorithms";

import {
    getAlgorithmStats,
    getAllSimulations,
    getUsers
} from "../../utils/adminData";

import { formatAverage, formatDay } from "../../utils/helpers";


export default function AnalyticsReports() {
    const report = useMemo(() => {
        const sims = getAllSimulations();
        const users = getUsers();
        const stats = getAlgorithmStats(sims);

        const average = (field) =>
            sims.length > 0
                ? sims.reduce((sum, sim) => sum + sim[field], 0) / sims.length
                : 0;

        /* last seven days, oldest first */

        const days = [];

        for (let offset = 6; offset >= 0; offset -= 1) {
            const day = new Date();

            day.setDate(day.getDate() - offset);

            days.push({
                label: formatDay(day.toISOString()),
                value: sims.filter(
                    (sim) =>
                        new Date(sim.createdAt).toDateString() === day.toDateString()
                ).length
            });
        }

        const perUser = {};

        sims.forEach((sim) => {
            perUser[sim.userName] = (perUser[sim.userName] || 0) + 1;
        });

        const topUsers = Object.entries(perUser)
            .map(([label, value]) => ({ label, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);

        return {
            sims,
            stats,
            days,
            topUsers,
            avgWaiting: average("avgWaiting"),
            avgTurnaround: average("avgTurnaround"),
            activeUsers: users.filter((user) => user.status === "active").length
        };
    }, []);

    const used = report.stats.filter((item) => item.count > 0);

    const shown = report.stats.filter(
        (item) => item.count > 0 || isAlgorithmEnabled(item.key)
    );

    return (
        <>
            <div className="dash-grid-4">
                <StatCard label="Total Simulations" value={report.sims.length} icon={Play} />
                <StatCard label="Active Users" value={report.activeUsers} icon={Activity} />
                <StatCard
                    label="Avg Waiting Time"
                    value={formatAverage(report.avgWaiting)}
                    icon={Clock}
                />
                <StatCard
                    label="Avg Turnaround Time"
                    value={formatAverage(report.avgTurnaround)}
                    icon={Timer}
                />
            </div>

            <div className="dash-grid-2 even">

                <section className="dash-card">
                    <div className="dash-card-head">
                        <div>
                            <h3>Simulations Per Day</h3>
                            <p>The last seven days.</p>
                        </div>
                    </div>

                    <BarList items={report.days} />
                </section>

                <section className="dash-card">
                    <div className="dash-card-head">
                        <div>
                            <h3>Algorithm Usage</h3>
                            <p>Total runs per algorithm.</p>
                        </div>
                    </div>

                    <BarList
                        items={shown.map((item) => ({
                            label: item.short,
                            value: item.count
                        }))}
                    />
                </section>

            </div>

            <div className="dash-grid-2 even">

                <section className="dash-card">
                    {used.length > 0 ? (
                        <PerformanceChart
                            title="Average Waiting Time By Algorithm"
                            hint="Lower is better. Across all recorded runs."
                            items={used.map((item) => ({
                                label: item.short,
                                value: item.avgWaiting
                            }))}
                        />
                    ) : (
                        <p className="side-hint">No simulations recorded yet.</p>
                    )}
                </section>

                <section className="dash-card">
                    <div className="dash-card-head">
                        <div>
                            <h3>Most Active Users</h3>
                            <p>By number of simulations run.</p>
                        </div>
                    </div>

                    <BarList items={report.topUsers} />
                </section>

            </div>
        </>
    );
}