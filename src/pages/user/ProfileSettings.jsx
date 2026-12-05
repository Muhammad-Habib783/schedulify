import { useState } from "react";

import { Link } from "react-router-dom";

import {
    clearHistory,
    clearProcessSets,
    getHistory,
    getProcessSets,
    getProfile,
    saveProfile
} from "../../utils/helpers";


export default function ProfileSettings() {
    const [profile, setProfile] = useState(getProfile);
    const [errors, setErrors] = useState({});
    const [saved, setSaved] = useState(false);

    const [counts, setCounts] = useState(() => ({
        simulations: getHistory().length,
        sets: getProcessSets().length
    }));

    const change = (field, value) => {
        setProfile({ ...profile, [field]: value });
        setSaved(false);
    };

    const handleSave = (event) => {
        event.preventDefault();

        const next = {};

        if (!profile.name.trim()) {
            next.name = "Enter your name.";
        }

        if (profile.email.trim() && !/^\S+@\S+\.\S+$/.test(profile.email.trim())) {
            next.email = "Enter a valid email address.";
        }

        setErrors(next);

        if (Object.keys(next).length > 0) return;

        saveProfile({
            name: profile.name.trim(),
            email: profile.email.trim(),
            course: profile.course.trim()
        });

        setSaved(true);
    };

    const wipeHistory = () => {
        if (window.confirm("Delete all saved simulations?")) {
            clearHistory();
            setCounts({ ...counts, simulations: 0 });
        }
    };

    const wipeSets = () => {
        if (window.confirm("Delete all saved process sets?")) {
            clearProcessSets();
            setCounts({ ...counts, sets: 0 });
        }
    };

    return (
        <div className="profile-grid">

            {/* PROFILE FORM */}

            <form className="dash-card" onSubmit={handleSave} noValidate>

                <div className="dash-card-head">
                    <div>
                        <h3>Your Profile</h3>
                        <p>Shown in the sidebar.</p>
                    </div>
                </div>

                <div className="form-stack">

                    <label className="form-field">
                        <span>Full Name</span>

                        <input
                            className={
                                errors.name
                                    ? "cell-input plain has-error"
                                    : "cell-input plain"
                            }
                            value={profile.name}
                            onChange={(event) => change("name", event.target.value)}
                            autoComplete="name"
                            maxLength={40}
                        />

                        {errors.name && (
                            <small className="form-error" role="alert">
                                {errors.name}
                            </small>
                        )}
                    </label>

                    <label className="form-field">
                        <span>Email Address</span>

                        <input
                            className={
                                errors.email
                                    ? "cell-input plain has-error"
                                    : "cell-input plain"
                            }
                            value={profile.email}
                            onChange={(event) => change("email", event.target.value)}
                            type="email"
                            autoComplete="email"
                            placeholder="Optional"
                        />

                        {errors.email && (
                            <small className="form-error" role="alert">
                                {errors.email}
                            </small>
                        )}
                    </label>

                    <label className="form-field">
                        <span>Course</span>

                        <input
                            className="cell-input plain"
                            value={profile.course}
                            onChange={(event) => change("course", event.target.value)}
                            maxLength={50}
                        />
                    </label>

                </div>

                <div className="dash-actions form-gap">
                    <button type="submit" className="pill pill-solid">
                        Save Changes
                    </button>

                    {saved && (
                        <span className="form-ok" role="status">
                            Saved.
                        </span>
                    )}
                </div>

            </form>


            {/* DATA */}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Your Data</h3>
                        <p>Stored in this browser only.</p>
                    </div>
                </div>

                <div className="data-rows">

                    <div className="data-row">
                        <div>
                            <strong>{counts.simulations} saved simulations</strong>
                            <span>
                                <Link to="/dashboard/history">Open history</Link>
                            </span>
                        </div>

                        <button
                            type="button"
                            className="pill pill-outline"
                            onClick={wipeHistory}
                            disabled={counts.simulations === 0}
                        >
                            Delete All
                        </button>
                    </div>

                    <div className="data-row">
                        <div>
                            <strong>{counts.sets} saved process sets</strong>
                            <span>
                                <Link to="/dashboard/processes">Open process sets</Link>
                            </span>
                        </div>

                        <button
                            type="button"
                            className="pill pill-outline"
                            onClick={wipeSets}
                            disabled={counts.sets === 0}
                        >
                            Delete All
                        </button>
                    </div>

                </div>

                <p className="side-hint form-gap">
                    Clearing the browser's site data also removes these. They
                    move to the database once the backend is connected.
                </p>

            </section>

        </div>
    );
}