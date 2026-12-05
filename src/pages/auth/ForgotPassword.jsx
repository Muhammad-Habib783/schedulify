import { useState } from "react";

import { Link } from "react-router-dom";

import { ArrowRight, Mail } from "lucide-react";

import AuthLayout, { Field } from "../../components/layout/AuthLayout";

import { requestPasswordReset } from "../../firebase/authService";

import { getRememberedEmail } from "../../firebase/session";


export default function ForgotPassword() {
    const [email, setEmail] = useState(getRememberedEmail);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [sentTo, setSentTo] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (busy) return;

        const value = email.trim();

        if (!value) return setError("Enter your email address.");

        if (!/^\S+@\S+\.\S+$/.test(value)) {
            return setError("Enter a valid email address.");
        }

        setError("");
        setBusy(true);

        const result = await requestPasswordReset(value);

        setBusy(false);

        if (!result.ok) return setError(result.error);

        setSentTo(value);
    };

    return (
        <AuthLayout
            switchText="Remembered it?"
            switchLabel="Log In"
            switchHref="/login"
            backTo="/login"
            art="queue"
            quoteLight="Locked Out?"
            quoteBold="Back In A Minute"
        >

            <div className="auth-heading">
                <h1>
                    <span className="title-light">Forgot Password</span>
                    <span className="title-bold">Reset Your Access</span>
                </h1>

                <p>
                    Enter the email you signed up with. If an account exists,
                    we send a link to choose a new password.
                </p>
            </div>

            {sentTo ? (
                <div className="auth-form">

                    <p
                        role="status"
                        style={{
                            padding: "12px 14px",
                            color: "var(--fg-soft)",
                            background: "var(--tint)",
                            border: "1px solid var(--line-strong)",
                            borderRadius: 12,
                            fontSize: 14,
                            lineHeight: 1.6
                        }}
                    >
                        If an account exists for <strong>{sentTo}</strong>, a
                        reset link is on its way. Check your inbox and your
                        spam folder. The link works once.
                    </p>

                    <button
                        type="button"
                        className="pill pill-outline auth-submit"
                        onClick={() => setSentTo("")}
                    >
                        Use A Different Email
                    </button>

                    <p className="auth-switch">
                        <Link to="/login" replace>Back to log in</Link>
                    </p>

                </div>
            ) : (
                <form className="auth-form" onSubmit={handleSubmit} noValidate>

                    <Field
                        id="forgot-email"
                        label="Email Address"
                        icon={Mail}
                        type="email"
                        placeholder="Enter your email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        error={error}
                    />

                    <button
                        type="submit"
                        className="pill pill-solid auth-submit"
                        disabled={busy}
                        aria-busy={busy}
                    >
                        {busy ? "Sending…" : "Send Reset Link"}
                        {!busy && <ArrowRight size={18} />}
                    </button>

                </form>
            )}

        </AuthLayout>
    );
}