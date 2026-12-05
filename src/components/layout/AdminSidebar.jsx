import { Link, NavLink, useNavigate } from "react-router-dom";

import {
    BarChart3,
    Cpu,
    LayoutDashboard,
    LifeBuoy,
    LogOut,
    Menu,
    Play,
    ScrollText,
    Settings,
    SlidersHorizontal,
    Users
} from "lucide-react";

import useAuth from "../../hooks/useAuth";


const MAIN_MENU = [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/algorithms", label: "Algorithms", icon: SlidersHorizontal },
    { to: "/admin/simulations", label: "Simulations", icon: Play },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 }
];

const SYSTEM_MENU = [
    { to: "/admin/logs", label: "Activity Logs", icon: ScrollText },
    { to: "/admin/settings", label: "System Settings", icon: Settings },
    { to: "/admin/support", label: "Support", icon: LifeBuoy }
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


export default function AdminSidebar({ open, onClose }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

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
                <span className="dash-avatar">
                    {(user?.name?.[0] || "A").toUpperCase()}
                </span>

                <div className="dash-profile-text">
                    <strong>{user?.name || "Administrator"}</strong>
                    <small>{user?.email || "System control"}</small>
                </div>

                <span className="dash-badge">Admin</span>
            </div>

            <MenuGroup label="Admin Menu" items={MAIN_MENU} />
            <MenuGroup label="System" items={SYSTEM_MENU} />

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