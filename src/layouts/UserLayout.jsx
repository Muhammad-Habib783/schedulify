import { useLocation } from "react-router-dom";

import DashboardLayout from "../components/layout/DashboardLayout";
import UserSidebar from "../components/layout/UserSidebar";


const TITLES = [
    ["/dashboard/new", "New Simulation"],
    ["/dashboard/visualizer", "Visualizer"],
    ["/dashboard/processes", "Process Sets"],
    ["/dashboard/results", "Simulation Results"],
    ["/dashboard/compare", "Algorithm Comparison"],
    ["/dashboard/history", "Simulation History"],
    ["/dashboard/algorithms", "Algorithms"],
    ["/dashboard/profile", "Profile Settings"]
];


export default function UserLayout() {
    const { pathname } = useLocation();

    const match = TITLES.find(([path]) => pathname.startsWith(path));

    return (
        <DashboardLayout
            Sidebar={UserSidebar}
            title={match ? match[1] : "Dashboard"}
        />
    );
}