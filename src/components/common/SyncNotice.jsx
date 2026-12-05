import { useEffect, useState } from "react";

import { X } from "lucide-react";

import { clearSyncProblem, getSyncProblem } from "../../utils/helpers";


/* A small notice at the bottom of the dashboard when something could
   not be loaded from, or saved to, the database. */

export default function SyncNotice() {
    const [message, setMessage] = useState(getSyncProblem);

    useEffect(() => {
        const show = (event) => setMessage(event.detail || "");

        window.addEventListener("schedulify-sync-error", show);

        return () => window.removeEventListener("schedulify-sync-error", show);
    }, []);

    if (!message) return null;

    return (
        <div
            role="alert"
            style={{
                position: "fixed",
                left: "50%",
                bottom: 16,
                zIndex: 60,
                display: "flex",
                alignItems: "center",
                gap: 12,
                maxWidth: "calc(100% - 32px)",
                padding: "10px 12px 10px 16px",
                color: "var(--fg)",
                background: "var(--surface)",
                border: "1px solid var(--line-strong)",
                borderRadius: 12,
                boxShadow: "var(--shadow)",
                fontSize: 13,
                transform: "translateX(-50%)"
            }}
        >
            <span>{message}</span>

            <button
                type="button"
                aria-label="Dismiss"
                onClick={() => {
                    clearSyncProblem();
                    setMessage("");
                }}
                style={{
                    flex: "none",
                    display: "grid",
                    placeItems: "center",
                    width: 26,
                    height: 26,
                    color: "var(--text-2)",
                    background: "transparent",
                    border: 0,
                    borderRadius: "50%"
                }}
            >
                <X size={14} />
            </button>
        </div>
    );
}