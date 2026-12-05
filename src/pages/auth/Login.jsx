import { useState } from "react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { ArrowRight, Mail } from "lucide-react";

import AuthLayout, {
    Field,
    PasswordField
} from "../../components/layout/AuthLayout";

import { getRememberedEmail } from "../../firebase/session";

import useAuth from "../../hooks/useAuth";


export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();

    const { login } = useAuth();

    /* "Remember me" keeps the email filled in on this device */

    const [email, setEmail] = useState(getRememberedEmail);
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(() => Boolean(getRememberedEmail()));
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const validate = () => {
        const next = {};

        if (!email.trim()) {
            next.email = "Enter your email address.";
        } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            next.email = "Enter a valid email address.";
        }

        if (!password) {
            next.password = "Enter your password.";
        }

        return next;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (busy) return;

        const next = validate();

        setErrors(next);

        if (Object.keys(next).length > 0) return;

        setBusy(true);

        const result = await login(email.trim(), password, remember);

        setBusy(false);

        if (!result.ok) {
            setErrors({ [result.field]: result.error });
            return;
        }

        const from = location.state && location.state.from;

        const target =
            result.user.role === "admin"
                ? "/admin"
                : from && from.startsWith("/dashboard")
                  ? from
                  : "/dashboard";

        navigate(target, { replace: true });
    };

    return (
        <AuthLayout
            switchText="Don't have an account?"
            switchLabel="Sign Up"
            switchHref="/signup"
            backTo="/"
            art="queue"
            quoteLight="Welcome Back."
            quoteBold="Every Process Is Waiting"
        >

            <div className="auth-heading">
                <h1>
                    <span className="title-light">Welcome Back</span>
                    <span className="title-bold">Log In To Schedulify</span>
                </h1>

                <p>
                    Log in to run simulations, compare algorithms, and open
                    your saved history.
                </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>

                <Field
                    id="login-email"
                    label="Email Address"
                    icon={Mail}
                    type="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    error={errors.email}
                />

                <PasswordField
                    id="login-password"
                    label="Password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    error={errors.password}
                />

                <div className="auth-extras">
                    <label
                        className="auth-check"
                        title="Keeps your email filled in on this device"
                    >
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(event) => setRemember(event.target.checked)}
                        />
                        Remember me
                    </label>

                    <Link to="/forgot-password" className="auth-link">
                        Forgot Password?
                    </Link>
                </div>

                <button
                    type="submit"
                    className="pill pill-solid auth-submit"
                    disabled={busy}
                    aria-busy={busy}
                >
                    {busy ? "Logging in…" : "Log In"}
                    {!busy && <ArrowRight size={18} />}
                </button>

            </form>

            <p className="auth-switch">
                Don't have an account?{" "}
                <Link to="/signup" replace>Sign up here</Link>
            </p>

        </AuthLayout>
    );
}