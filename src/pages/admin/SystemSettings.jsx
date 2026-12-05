import { useState } from "react";

import { getSettings, resetAdminData, saveSettings } from "../../utils/adminData";


export default function SystemSettings() {
    const [settings, setSettings] = useState(getSettings);
    const [errors, setErrors] = useState({});
    const [saved, setSaved] = useState(false);

    const change = (field, value) => {
        setSettings({ ...settings, [field]: value });
        setSaved(false);
    };

    const handleSave = (event) => {
        event.preventDefault();

        const next = {};

        const quantum = Number(settings.defaultQuantum);
        const max = Number(settings.maxProcesses);

        if (!String(settings.siteName).trim()) {
            next.siteName = "Enter a site name.";
        }

        if (!/^\S+@\S+\.\S+$/.test(String(settings.supportEmail).trim())) {
            next.supportEmail = "Enter a valid email address.";
        }

        if (!Number.isInteger(quantum) || quantum < 1) {
            next.defaultQuantum = "Use a whole number, 1 or more.";
        }

        if (!Number.isInteger(max) || max < 1 || max > 50) {
            next.maxProcesses = "Use a whole number from 1 to 50.";
        }

        setErrors(next);

        if (Object.keys(next).length > 0) return;

        saveSettings({
            ...settings,
            siteName: String(settings.siteName).trim(),
            supportEmail: String(settings.supportEmail).trim(),
            defaultQuantum: quantum,
            maxProcesses: max
        });

        setSaved(true);
    };

        const handleReset = async () => {
        if (
            !window.confirm(
                "Reset every setting and algorithm switch to its default?"
            )
        ) {
            return;
        }

        const problem = await resetAdminData();

        if (problem) {
            window.alert(problem);
            return;
        }

        window.location.reload();
    };

    return (
        <div className="profile-grid">

            <form className="dash-card" onSubmit={handleSave} noValidate>

                <div className="dash-card-head">
                    <div>
                        <h3>General</h3>
                        <p>
                            Saved in this browser. Sign-ups and maintenance mode
                            take effect straight away.
                        </p>
                    </div>
                </div>

                <div className="form-stack">

                    <label className="form-field">
                        <span>Site Name</span>
                        <input
                            className={errors.siteName ? "cell-input plain has-error" : "cell-input plain"}
                            value={settings.siteName}
                            onChange={(event) => change("siteName", event.target.value)}
                            maxLength={30}
                        />
                        {errors.siteName && <small className="form-error">{errors.siteName}</small>}
                    </label>

                    <label className="form-field">
                        <span>Support Email</span>
                        <input
                            className={errors.supportEmail ? "cell-input plain has-error" : "cell-input plain"}
                            value={settings.supportEmail}
                            onChange={(event) => change("supportEmail", event.target.value)}
                        />
                        {errors.supportEmail && <small className="form-error">{errors.supportEmail}</small>}
                    </label>

                    <div className="form-row-2">
                        <label className="form-field">
                            <span>Default Time Quantum</span>
                            <input
                                className={errors.defaultQuantum ? "cell-input num has-error" : "cell-input num"}
                                value={settings.defaultQuantum}
                                onChange={(event) => change("defaultQuantum", event.target.value)}
                                inputMode="numeric"
                            />
                            {errors.defaultQuantum && <small className="form-error">{errors.defaultQuantum}</small>}
                        </label>

                        <label className="form-field">
                            <span>Max Processes Per Run</span>
                            <input
                                className={errors.maxProcesses ? "cell-input num has-error" : "cell-input num"}
                                value={settings.maxProcesses}
                                onChange={(event) => change("maxProcesses", event.target.value)}
                                inputMode="numeric"
                            />
                            {errors.maxProcesses && <small className="form-error">{errors.maxProcesses}</small>}
                        </label>
                    </div>

                    <div className="setting-row">
                        <div>
                            <strong>Allow New Sign-Ups</strong>
                            <span>Turn off to stop new accounts being created.</span>
                        </div>

                        <label className="switch">
                            <input
                                type="checkbox"
                                checked={settings.allowSignups}
                                onChange={(event) => change("allowSignups", event.target.checked)}
                                aria-label="Allow new sign-ups"
                            />
                            <span />
                        </label>
                    </div>

                    <div className="setting-row">
                        <div>
                            <strong>Maintenance Mode</strong>
                            <span>Stops non-admin users from logging in while you make changes.</span>
                        </div>

                        <label className="switch">
                            <input
                                type="checkbox"
                                checked={settings.maintenance}
                                onChange={(event) => change("maintenance", event.target.checked)}
                                aria-label="Maintenance mode"
                            />
                            <span />
                        </label>
                    </div>

                </div>

                <div className="dash-actions form-gap">
                    <button type="submit" className="pill pill-solid">
                        Save Settings
                    </button>

                    {saved && <span className="form-ok" role="status">Saved.</span>}
                </div>

            </form>

                        <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Reset Settings</h3>
                        <p>Put every setting back to its default.</p>
                    </div>
                </div>

                <p className="side-rule">
                    Resetting restores the original settings and switches every
                    algorithm back to its default. Accounts, simulations, logs
                    and tickets are never touched.
                </p>

                <button
                    type="button"
                    className="pill pill-outline form-gap"
                    onClick={handleReset}
                >
                    Reset Settings
                </button>

            </section>
        </div>
    );
}