import { useEffect, useState } from "react";

import { Link, useLocation } from "react-router-dom";

import { LayoutDashboard, Menu, Play } from "lucide-react";

import ThemeToggle from "../common/ThemeToggle";

import useAuth from "../../hooks/useAuth";

import { getProfile, greeting } from "../../utils/helpers";


const firstName = (full) => {
    const first = String(full || "").trim().split(/\s+/)[0];

    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
};


/* action: leave it out for the default "New Simulation" button,
   or pass your own element (or null for no button). */

export default function DashboardHeader({ title, onMenu, action }) {
    const { user } = useAuth();
    const { pathname } = useLocation();

    /* the user side shows the name from Profile Settings and
       follows it live when it is saved */

    const [profile, setProfile] = useState(getProfile);

    useEffect(() => {
        const refresh = () => setProfile(getProfile());

        window.addEventListener("schedulify-profile", refresh);

        return () => window.removeEventListener("schedulify-profile", refresh);
    }, []);

    const onUserSide = pathname.startsWith("/dashboard");
    const showAdminLink = onUserSide && user && user.role === "admin";

    const name = firstName(
        onUserSide
            ? profile.name || (user && user.name)
            : user && user.name
    );

    return (
        <header className="dash-header">

            <button
                type="button"
                className="dash-menu"
                onClick={onMenu}
                aria-label="Open menu"
            >
                <Menu size={18} />
            </button>

            <div className="dash-header-text">
                <p>
                    {greeting()}
                    {name ? (
                        <>
                            ,{" "}
                            <span className="dash-welcome">welcome back </span>
                            {name}
                        </>
                    ) : (
                        <span className="dash-welcome">, welcome back</span>
                    )}
                </p>

                <h2>{title}</h2>
            </div>

            <div className="dash-header-actions">

                <ThemeToggle />

                {showAdminLink && (
                    <Link to="/admin" className="pill pill-outline">
                        <LayoutDashboard size={15} />
                        Admin View
                    </Link>
                )}

                {action === undefined ? (
                    <Link to="/dashboard/new" className="pill pill-solid">
                        <Play size={15} />
                        New Simulation
                    </Link>
                ) : (
                    action
                )}

            </div>

        </header>
    );
}