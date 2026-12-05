import { useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import { ArrowRight, Mail, User } from "lucide-react";

import AuthLayout, {
    Field,
    PasswordField
} from "../../components/layout/AuthLayout";

import useAuth from "../../hooks/useAuth";


export default function Signup() {
    const navigate = useNavigate();

    const { signup } = useAuth();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [agreed, setAgreed] = useState(false);
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const validate = () => {
        const next = {};

        if (!name.trim()) {
            next.name = "Enter your full name.";
        }

        if (!email.trim()) {
            next.email = "Enter your email address.";
        } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            next.email = "Enter a valid email address.";
        }

        if (!password) {
            next.password = "Create a password.";
        } else if (password.length < 8) {
            next.password = "Use at least 8 characters.";
        }

        if (!confirm) {
            next.confirm = "Confirm your password.";
        } else if (confirm !== password) {
            next.confirm = "The passwords do not match.";
        }

        if (!agreed) {
            next.agreed = "Agree to the terms to continue.";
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

        const result = await signup(name.trim(), email.trim(), password);

        setBusy(false);

        if (!result.ok) {
            setErrors({ [result.field]: result.error });
            return;
        }

        navigate("/dashboard", { replace: true });
    };

    return (
        <AuthLayout
            switchText="Already have an account?"
            switchLabel="Log In"
            switchHref="/login"
            backTo="/login"
            art="compare"
            quoteLight="Join Schedulify."
            quoteBold="Visualize Every Process"
        >

            <div className="auth-heading">
                <h1>
                    <span className="title-light">Create Your Account</span>
                    <span className="title-bold">Start Simulating</span>
                </h1>

                <p>
                    Join to build process sets, compare scheduling algorithms,
                    and keep your simulation history.
                </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>

                <Field
                    id="signup-name"
                    label="Full Name"
                    icon={User}
                    type="text"
                    placeholder="Enter your full name"
                    autoComplete="name"
                    maxLength={60}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    error={errors.name}
                />

                <Field
                    id="signup-email"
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
                    id="signup-password"
                    label="Password"
                    placeholder="Create a password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    error={errors.password}
                />

                <PasswordField
                    id="signup-confirm"
                    label="Confirm Password"
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    error={errors.confirm}
                />

                <div className="auth-agree">
                    <label className="auth-check">
                        <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(event) => setAgreed(event.target.checked)}
                            aria-invalid={errors.agreed ? "true" : "false"}
                            aria-describedby={errors.agreed ? "signup-agree-error" : undefined}
                        />
                        I agree to the terms
                    </label>

                    {errors.agreed && (
                        <p
                            className="field-error"
                            id="signup-agree-error"
                            role="alert"
                        >
                            {errors.agreed}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    className="pill pill-solid auth-submit"
                    disabled={busy}
                    aria-busy={busy}
                >
                    {busy ? "Creating account…" : "Sign Up"}
                    {!busy && <ArrowRight size={18} />}
                </button>

            </form>

            <p className="auth-switch">
                Already have an account?{" "}
                <Link to="/login" replace>Log in here</Link>
            </p>

        </AuthLayout>
    );
}