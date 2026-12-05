import { Link, useLocation } from "react-router-dom";

import { LayoutDashboard } from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import AdminSidebar from "../components/layout/AdminSidebar";


const TITLES = [
    ["/admin/users", "User Management"],
    ["/admin/algorithms", "Algorithm Management"],
    ["/admin/simulations", "Simulation Management"],
    ["/admin/analytics", "Analytics Reports"],
    ["/admin/logs", "Activity Logs"],
    ["/admin/settings", "System Settings"],
    ["/admin/support", "Support"]
];


export default function AdminLayout() {
    const { pathname } = useLocation();

    const match = TITLES.find(([path]) => pathname.startsWith(path));

    return (
        <DashboardLayout
            Sidebar={AdminSidebar}
            title={match ? match[1] : "Admin Overview"}
            action={
                <Link to="/dashboard" className="pill pill-outline">
                    <LayoutDashboard size={15} />
                    User View
                </Link>
            }
        />
    );
}