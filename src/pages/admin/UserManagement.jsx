import { useEffect, useState } from "react";

import {
    MoreHorizontal,
    Plus,
    RefreshCw,
    RotateCcw,
    Search
} from "lucide-react";

import {
    addUser,
    deleteUser,
    getAllSimulations,
    getAllUsers,
    loadAdminUsers,
    restoreUser,
    sendUserReset,
    setUserRole,
    setUserStatus,
    suggestPassword
} from "../../utils/adminData";

import { formatDate } from "../../utils/helpers";


const FILTERS = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "blocked", label: "Blocked" },
    { key: "admin", label: "Admins" },
    { key: "deleted", label: "Deleted" }
];

const MIN_PASSWORD = 6;
const MENU_HEIGHT = 190;


export default function UserManagement() {
    const [users, setUsers] = useState(getAllUsers);
    const [sims] = useState(getAllSimulations);

    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [busy, setBusy] = useState(false);

    const [form, setForm] = useState(null);
    const [formError, setFormError] = useState("");

    const [notice, setNotice] = useState("");
    const [okMessage, setOkMessage] = useState("");

    /* the open row menu: { user, top, bottom, right } */

    const [menu, setMenu] = useState(null);

    const refresh = () => setUsers(getAllUsers());

    const liveCount = users.filter((user) => user.status !== "deleted").length;
    const deletedCount = users.length - liveCount;

    /* runs an admin action that returns an error message or null */

    const run = async (action) => {
        if (busy) return "busy";

        setBusy(true);

        const problem = await action();

        setBusy(false);
        setNotice(problem || "");
        setOkMessage("");
        refresh();

        return problem;
    };

    /* close the menu on outside click, Escape, scroll or resize */

    useEffect(() => {
        if (!menu) return undefined;

        const close = () => setMenu(null);

        const onDown = (event) => {
            if (
                !event.target.closest(".action-menu") &&
                !event.target.closest(".menu-trigger")
            ) {
                close();
            }
        };

        const onKey = (event) => {
            if (event.key === "Escape") close();
        };

        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);

        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", close);
            window.removeEventListener("scroll", close, true);
        };
    }, [menu]);

    const openMenu = (event, user) => {
        if (menu && menu.user.id === user.id) {
            setMenu(null);
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const right = window.innerWidth - rect.right;

        /* open upwards when there is no room below */

        if (rect.bottom + MENU_HEIGHT > window.innerHeight) {
            setMenu({
                user,
                right,
                bottom: window.innerHeight - rect.top + 6
            });
        } else {
            setMenu({ user, right, top: rect.bottom + 6 });
        }
    };

    /* removed users only show in the Deleted tab */

    const visible = users.filter((user) => {
        const removed = user.status === "deleted";
        const text = `${user.name} ${user.email}`.toLowerCase();

        if (!text.includes(query.trim().toLowerCase())) return false;

        if (filter === "deleted") return removed;

        if (removed) return false;

        return (
            filter === "all" ||
            user.status === filter ||
            (filter === "admin" && user.role === "admin")
        );
    });

    const openForm = () => {
        setFormError("");
        setForm({
            name: "",
            email: "",
            password: suggestPassword(),
            role: "user"
        });
    };

    const handleAdd = async (event) => {
        event.preventDefault();

        if (busy) return;

        const name = form.name.trim();
        const email = form.email.trim();

        if (!name) return setFormError("Enter a name.");

        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return setFormError("Enter a valid email address.");
        }

        if (form.password.length < MIN_PASSWORD) {
            return setFormError(`Use a password of at least ${MIN_PASSWORD} characters.`);
        }

        setBusy(true);

        const result = await addUser({
            name,
            email,
            password: form.password,
            role: form.role
        });

        setBusy(false);

        if (!result.ok) return setFormError(result.error);

        setForm(null);
        setFormError("");
        setNotice("");
        setOkMessage(`${name} can now log in with ${email}.`);
        refresh();
    };

    const handleRefresh = async () => {
        if (busy) return;

        setBusy(true);

        try {
            await loadAdminUsers();
            setNotice("");
        } catch {
            setNotice("Could not load the users. Check your connection and the Firestore rules.");
        }

        setBusy(false);
        refresh();
    };

    const handleDelete = (user) => {
        if (
            window.confirm(
                `Delete ${user.name}? They can no longer log in. You can restore them later from the Deleted tab.`
            )
        ) {
            run(() => deleteUser(user.id));
        }
    };

    const handleRestore = async (user) => {
        const problem = await run(() => restoreUser(user.id));

        if (!problem) setOkMessage(`${user.name} is active again.`);
    };

    const handleReset = async (user) => {
        if (!window.confirm(`Send a password reset email to ${user.email}?`)) return;

        const problem = await run(() => sendUserReset(user.id));

        if (!problem) setOkMessage(`Password reset email sent to ${user.email}.`);
    };

    /* menu actions */

    const menuAction = (action) => {
        const user = menu.user;

        setMenu(null);

        if (action === "reset") {
            handleReset(user);
        } else if (action === "status") {
            run(() =>
                setUserStatus(user.id, user.status === "active" ? "blocked" : "active")
            );
        } else if (action === "role") {
            run(() => setUserRole(user.id, user.role === "admin" ? "user" : "admin"));
        } else if (action === "delete") {
            handleDelete(user);
        }
    };

    return (
        <>
            {form && (
                <form className="dash-card" onSubmit={handleAdd} noValidate>

                    <div className="dash-card-head">
                        <div>
                            <h3>Add User</h3>
                            <p>
                                A real account is created. The user can log in
                                right away with this email and password.
                            </p>
                        </div>
                    </div>

                    <div className="form-stack">

                        <div className="form-row-2">
                            <label className="form-field">
                                <span>Full Name</span>
                                <input
                                    className="cell-input plain"
                                    value={form.name}
                                    onChange={(event) =>
                                        setForm({ ...form, name: event.target.value })
                                    }
                                    maxLength={40}
                                    autoComplete="off"
                                />
                            </label>

                            <label className="form-field">
                                <span>Email Address</span>
                                <input
                                    className="cell-input plain"
                                    value={form.email}
                                    onChange={(event) =>
                                        setForm({ ...form, email: event.target.value })
                                    }
                                    autoComplete="off"
                                />
                            </label>
                        </div>

                        <div className="form-row-2">
                            <label className="form-field">
                                <span>Starting Password</span>
                                <input
                                    className="cell-input plain"
                                    value={form.password}
                                    onChange={(event) =>
                                        setForm({ ...form, password: event.target.value })
                                    }
                                    autoComplete="off"
                                />
                            </label>

                            <label className="form-field">
                                <span>Role</span>
                                <select
                                    className="dash-select"
                                    value={form.role}
                                    onChange={(event) =>
                                        setForm({ ...form, role: event.target.value })
                                    }
                                >
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </label>
                        </div>

                    </div>

                    {formError && (
                        <p className="form-error form-gap" role="alert">
                            {formError}
                        </p>
                    )}

                    <div className="dash-actions form-gap">
                        <button type="submit" className="pill pill-solid" disabled={busy}>
                            {busy ? "Creating…" : "Add User"}
                        </button>

                        <button
                            type="button"
                            className="pill pill-outline"
                            disabled={busy}
                            onClick={() => {
                                setForm(null);
                                setFormError("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            )}

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>{liveCount} Users</h3>
                        <p>Add accounts, send password resets, block, remove or restore users.</p>
                    </div>

                    <div className="dash-actions">
                        <button
                            type="button"
                            className="pill pill-outline"
                            onClick={handleRefresh}
                            disabled={busy}
                        >
                            <RefreshCw size={15} />
                            Refresh
                        </button>

                        {!form && (
                            <button
                                type="button"
                                className="pill pill-solid"
                                onClick={openForm}
                                disabled={busy}
                            >
                                <Plus size={15} />
                                Add User
                            </button>
                        )}
                    </div>
                </div>

                <div className="dash-tabs" role="tablist" aria-label="Filter users">
                    {FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            role="tab"
                            aria-selected={filter === item.key}
                            className="dash-tab"
                            onClick={() => setFilter(item.key)}
                        >
                            {item.label}
                            {item.key === "deleted" && deletedCount > 0
                                ? ` (${deletedCount})`
                                : ""}
                        </button>
                    ))}
                </div>

                <label className="search-box">
                    <Search size={16} />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search by name or email"
                        aria-label="Search users"
                    />
                </label>

                {busy && (
                    <p className="side-hint form-gap" role="status">
                        Working…
                    </p>
                )}

                {notice && (
                    <p className="form-error form-gap" role="alert">
                        {notice}
                    </p>
                )}

                {okMessage && (
                    <p className="form-ok form-gap" role="status">
                        {okMessage}
                    </p>
                )}

                <div className="table-scroll">
                    <table className="data-table stack-table users-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Runs</th>
                                <th>Joined</th>
                                <th aria-label="Actions" />
                            </tr>
                        </thead>

                        <tbody>
                            {visible.map((user) => (
                                <tr key={user.id}>
                                    <td data-label="Name">{user.name}</td>
                                    <td data-label="Email">{user.email}</td>
                                    <td data-label="Role">{user.role}</td>
                                    <td data-label="Status">
                                        <span
                                            className={
                                                user.status === "active"
                                                    ? "status active"
                                                    : "status blocked"
                                            }
                                        >
                                            {user.status}
                                        </span>
                                    </td>
                                    <td data-label="Runs">
                                        {sims.filter((sim) => sim.ownerId === user.id).length}
                                    </td>
                                    <td data-label="Joined">{formatDate(user.joinedAt)}</td>
                                    <td data-label="Actions">
                                        {user.status === "deleted" ? (
                                            <button
                                                type="button"
                                                className="pill pill-outline"
                                                onClick={() => handleRestore(user)}
                                                disabled={busy}
                                            >
                                                <RotateCcw size={14} />
                                                Restore
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                className="icon-button menu-trigger"
                                                onClick={(event) => openMenu(event, user)}
                                                aria-label={`Actions for ${user.name}`}
                                                aria-haspopup="menu"
                                                aria-expanded={Boolean(menu && menu.user.id === user.id)}
                                            >
                                                <MoreHorizontal size={18} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}

                            {visible.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="table-empty">
                                        {filter === "deleted"
                                            ? "No deleted users."
                                            : "No users match."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

            </section>

            {menu && (
                <div
                    className="action-menu"
                    role="menu"
                    style={{
                        top: menu.top,
                        bottom: menu.bottom,
                        right: menu.right
                    }}
                >
                    <button type="button" role="menuitem" onClick={() => menuAction("reset")}>
                        Send Reset Email
                    </button>

                    <button type="button" role="menuitem" onClick={() => menuAction("status")}>
                        {menu.user.status === "active" ? "Block" : "Unblock"}
                    </button>

                    <button type="button" role="menuitem" onClick={() => menuAction("role")}>
                        {menu.user.role === "admin" ? "Make User" : "Make Admin"}
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        className="danger"
                        onClick={() => menuAction("delete")}
                    >
                        Delete
                    </button>
                </div>
            )}
        </>
    );
}