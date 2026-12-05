import { useEffect, useRef, useState } from "react";

import { Outlet, useLocation } from "react-router-dom";

import DashboardHeader from "./DashboardHeader";
import SyncNotice from "../common/SyncNotice";

import "../../styles/dashboard.css";
import "../../styles/dashboard-mobile.css";


const COLLAPSE_KEY = "schedulify_sidebar_collapsed";

const isMobile = () => window.matchMedia("(max-width: 900px)").matches;


/* Shell shared by the user and admin dashboards.
   Desktop: the three-line button hides or shows the sidebar.
   Mobile: the sidebar is a slide-in drawer. */

export default function DashboardLayout({ Sidebar, title, action }) {
    const [menuOpen, setMenuOpen] = useState(false);

    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(COLLAPSE_KEY) === "1";
        } catch {
            return false;
        }
    });

    const location = useLocation();
    const contentRef = useRef(null);

    useEffect(() => {
        setMenuOpen(false);

        if (contentRef.current) {
            contentRef.current.scrollTo(0, 0);
        }
    }, [location.pathname]);

    const remember = (value) => {
        setCollapsed(value);

        try {
            localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
        } catch {
            /* ignore */
        }
    };

    const closeSidebar = () => {
        if (isMobile()) {
            setMenuOpen(false);
        } else {
            remember(true);
        }
    };

    const openSidebar = () => {
        if (isMobile()) {
            setMenuOpen(true);
        } else {
            remember(false);
        }
    };

    return (
        <div className={collapsed ? "dash collapsed" : "dash"}>

            <Sidebar open={menuOpen} onClose={closeSidebar} />

            {menuOpen && (
                <button
                    type="button"
                    className="dash-overlay"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                />
            )}

            <div className="dash-main">

                <SyncNotice />
                

                <DashboardHeader
                    title={title}
                    action={action}
                    onMenu={openSidebar}
                />

                <main className="dash-content" ref={contentRef}>
                    <div className="dash-page">
                        <Outlet />
                    </div>
                </main>

            </div>

        </div>
    );
}