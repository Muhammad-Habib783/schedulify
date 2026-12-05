import { useEffect, useState } from "react";

import { Link, NavLink, useNavigate } from "react-router-dom";

import {
    BarChart3,
    BookOpen,
    Cpu,
    GitCompareArrows,
    History,
    LayoutDashboard,
    ListChecks,
    LogOut,
    Menu,
    MonitorPlay,
    Play,
    Settings
} from "lucide-react";

import { getProfile } from "../../utils/helpers";

import useAuth from "../../hooks/useAuth";


const MAIN_MENU = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/dashboard/new", label: "New Simulation", icon: Play },
    { to: "/dashboard/visualizer", label: "Visualizer", icon: MonitorPlay },
    { to: "/dashboard/processes", label: "Process Sets", icon: ListChecks },
    { to: "/dashboard/results", label: "Results", icon: BarChart3 },
    { to: "/dashboard/compare", label: "Comparison", icon: GitCompareArrows },
    { to: "/dashboard/history", label: "History", icon: History }
];

const SETTINGS_MENU = [
    { to: "/dashboard/algorithms", label: "Algorithms", icon: BookOpen },
    { to: "/dashboard/profile", label: "Profile", icon: Settings }
];

const linkClass = ({ isActive }) =>
    isActive ? "dash-link active" : "dash-link";


function MenuGroup({ label, items }) {
    return (
        <div>
            <p className="dash-section-label">{label}</p>

            <nav className="dash-nav" aria-label={label}>
                {items.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={linkClass}
                        >
                            <Icon size={18} />
                            {item.label}
                        </NavLink>
                    );
                })}
            </nav>
        </div>
    );
}


export default function UserSidebar({ open, onClose }) {
    const [profile, setProfile] = useState(getProfile);

    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    useEffect(() => {
        const refresh = () => setProfile(getProfile());

        window.addEventListener("schedulify-profile", refresh);

        return () => window.removeEventListener("schedulify-profile", refresh);
    }, []);

    const initial = (profile.name.trim()[0] || "S").toUpperCase();

    return (
        <aside className={open ? "dash-sidebar open" : "dash-sidebar"}>

                        <div className="dash-sidebar-top">
                <button
                    type="button"
                    className="dash-close"
                    onClick={onClose}
                    aria-label="Hide sidebar"
                >
                    <Menu size={18} />
                </button>

                <Link to="/" className="brand">
                    <Cpu size={22} />
                    <span>Schedulify</span>
                </Link>
            </div>

            <div className="dash-profile">
                <span className="dash-avatar">{initial}</span>

                <div className="dash-profile-text">
                    <strong>{profile.name}</strong>
                    <small>{profile.course || "Student"}</small>
                </div>

                <span className="dash-badge">User</span>
            </div>

            <MenuGroup label="Main Menu" items={MAIN_MENU} />
            <MenuGroup label="Settings & Help" items={SETTINGS_MENU} />

            <div className="dash-sidebar-foot">
                <button
                    type="button"
                    className="dash-link dash-logout"
                    onClick={handleLogout}
                >
                    <LogOut size={18} />
                    Log Out
                </button>
            </div>

        </aside>
    );
}