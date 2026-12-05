import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";

import useAuth from "../hooks/useAuth";

import LandingPage from "../pages/LandingPage";
import Login from "../pages/auth/Login";
import Signup from "../pages/auth/Signup";
import ForgotPassword from "../pages/auth/ForgotPassword";

import UserLayout from "../layouts/UserLayout";
import AdminLayout from "../layouts/AdminLayout";

import UserOverview from "../pages/user/UserOverview";
import NewSimulation from "../pages/user/NewSimulation";
import ProcessManagement from "../pages/user/ProcessManagement";
import SimulationResults from "../pages/user/SimulationResults";
import AlgorithmComparison from "../pages/user/AlgorithmComparison";
import SimulationHistory from "../pages/user/SimulationHistory";
import AlgorithmSelection from "../pages/user/AlgorithmSelection";
import ProfileSettings from "../pages/user/ProfileSettings";
import AlgorithmVisualizer from "../pages/user/AlgorithmVisualizer";

import AdminOverview from "../pages/admin/AdminOverview";
import UserManagement from "../pages/admin/UserManagement";
import AlgorithmManagement from "../pages/admin/AlgorithmManagement";
import SimulationManagement from "../pages/admin/SimulationManagement";
import AnalyticsReports from "../pages/admin/AnalyticsReports";
import ActivityLogs from "../pages/admin/ActivityLogs";
import SystemSettings from "../pages/admin/SystemSettings";
import SupportHelp from "../pages/admin/SupportHelp";


const homeOf = (user) => (user.role === "admin" ? "/admin" : "/dashboard");


/* Shown while Firebase restores the saved session */

function Splash() {
    return (
        <div
            role="status"
            style={{
                minHeight: "100vh",
                display: "grid",
                placeItems: "center",
                color: "var(--text-3)",
                fontSize: 14
            }}
        >
            Loading…
        </div>
    );
}


/* Needs a login. role="admin" also needs the admin role. */

function RequireAuth({ role, children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <Splash />;

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname }}
            />
        );
    }

    if (role === "admin" && user.role !== "admin") {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}


/* Login, signup and forgot password are for logged-out visitors only. */

function GuestOnly({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <Splash />;

    if (user) {
        const from = location.state && location.state.from;

        const target =
            user.role === "admin"
                ? "/admin"
                : from && from.startsWith("/dashboard")
                  ? from
                  : "/dashboard";

        return <Navigate to={target} replace />;
    }

    return children;
}


/* The landing page is for visitors who are not logged in.
   A saved login (under 10 minutes old) goes straight to its dashboard. */

function LandingGate() {
    const { user, loading } = useAuth();

    if (loading) return <Splash />;

    if (user) return <Navigate to={homeOf(user)} replace />;

    return <LandingPage />;
}


function Placeholder({ title }) {
    return (
        <div
            style={{
                minHeight: "100vh",
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                padding: 24
            }}
        >
            <div>
                <h1 style={{ fontFamily: "var(--display)", fontSize: 32 }}>
                    {title}
                </h1>

                <p style={{ margin: "12px 0 24px", color: "var(--text-2)" }}>
                    This page has not been built yet.
                </p>

                <Link to="/" className="pill pill-solid">
                    Back To Home
                </Link>
            </div>
        </div>
    );
}


export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<LandingGate />} />

            <Route
                path="/login"
                element={
                    <GuestOnly>
                        <Login />
                    </GuestOnly>
                }
            />

            <Route
                path="/signup"
                element={
                    <GuestOnly>
                        <Signup />
                    </GuestOnly>
                }
            />

            <Route
                path="/forgot-password"
                element={
                    <GuestOnly>
                        <ForgotPassword />
                    </GuestOnly>
                }
            />

            <Route
                path="/dashboard"
                element={
                    <RequireAuth>
                        <UserLayout />
                    </RequireAuth>
                }
            >
                <Route index element={<UserOverview />} />
                <Route path="new" element={<NewSimulation />} />
                <Route path="visualizer" element={<AlgorithmVisualizer />} />
                <Route path="processes" element={<ProcessManagement />} />
                <Route path="results" element={<SimulationResults />} />
                <Route path="results/:id" element={<SimulationResults />} />
                <Route path="compare" element={<AlgorithmComparison />} />
                <Route path="history" element={<SimulationHistory />} />
                <Route path="algorithms" element={<AlgorithmSelection />} />
                <Route path="profile" element={<ProfileSettings />} />
            </Route>

            <Route
                path="/admin"
                element={
                    <RequireAuth role="admin">
                        <AdminLayout />
                    </RequireAuth>
                }
            >
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<UserManagement />} />
                <Route path="algorithms" element={<AlgorithmManagement />} />
                <Route path="simulations" element={<SimulationManagement />} />
                <Route path="analytics" element={<AnalyticsReports />} />
                <Route path="logs" element={<ActivityLogs />} />
                <Route path="settings" element={<SystemSettings />} />
                <Route path="support" element={<SupportHelp />} />
            </Route>

            <Route path="*" element={<Placeholder title="Page Not Found" />} />
        </Routes>
    );
}