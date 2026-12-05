import { useMemo } from "react";

import { Link } from "react-router-dom";

import { Activity, LifeBuoy, Play, Users } from "lucide-react";

import BarList from "../../components/common/BarList";
import StatCard from "../../components/common/StatCard";

import { isAlgorithmEnabled } from "../../data/algorithms";

import {
    getAlgorithmStats,
    getAllSimulations,
    getLogs,
    getTickets,
    getUsers
} from "../../utils/adminData";

import { formatDate } from "../../utils/helpers";


export default function AdminOverview() {
    const data = useMemo(() => {
        const users = getUsers();
        const sims = getAllSimulations();

        return {
            users,
            sims,
            stats: getAlgorithmStats(sims).filter(
                (item) => item.count > 0 || isAlgorithmEnabled(item.key)
            ),
            logs: getLogs().slice(0, 6),
            openTickets: getTickets().filter((ticket) => ticket.status === "open").length
        };
    }, []);

    const active = data.users.filter((user) => user.status === "active").length;

    return (
        <>
            <div className="dash-grid-4">
                <StatCard label="Total Users" value={data.users.length} icon={Users} />
                <StatCard label="Active Users" value={active} icon={Activity} />
                <StatCard label="Simulations Run" value={data.sims.length} icon={Play} />
                <StatCard label="Open Tickets" value={data.openTickets} icon={LifeBuoy} />
            </div>

            <div className="dash-grid-2">

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Recent Activity</h3>
                            <p>The latest actions across the system.</p>
                        </div>

                        <Link to="/admin/logs" className="pill pill-outline">
                            View All
                        </Link>
                    </div>

                    <ul className="log-list">
                        {data.logs.map((log) => (
                            <li key={log.id}>
                                <div>
                                    <strong>{log.action}</strong>
                                    <span>
                                        {log.actor}
                                        {log.detail && ` · ${log.detail}`}
                                    </span>
                                </div>

                                <time>{formatDate(log.createdAt)}</time>
                            </li>
                        ))}
                    </ul>

                </section>

                <section className="dash-card">

                    <div className="dash-card-head">
                        <div>
                            <h3>Algorithm Usage</h3>
                            <p>Simulations run per algorithm.</p>
                        </div>
                    </div>

                    <BarList
                        items={data.stats.map((item) => ({
                            label: item.short,
                            value: item.count
                        }))}
                    />

                </section>

            </div>

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Newest Users</h3>
                        <p>The last people to join.</p>
                    </div>

                    <Link to="/admin/users" className="pill pill-outline">
                        Manage Users
                    </Link>
                </div>

                <div className="table-scroll">
                    <table className="data-table stack-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Joined</th>
                            </tr>
                        </thead>

                        <tbody>
                            {[...data.users]
                                .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
                                .slice(0, 5)
                                .map((user) => (
                                    <tr key={user.id}>
                                        <td data-label="Name">{user.name}</td>
                                        <td data-label="Email">{user.email}</td>
                                        <td data-label="Role">{user.role}</td>
                                        <td data-label="Status">
                                            <span className={`status ${user.status}`}>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td data-label="Joined">{formatDate(user.joinedAt)}</td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>

            </section>
        </>
    );
}