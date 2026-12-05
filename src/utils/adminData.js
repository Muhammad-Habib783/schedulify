/* =========================================================
   ADMIN DATA
   Everything here lives in Firestore and is loaded into memory
   when someone signs in, so every page keeps reading it instantly:
   accounts (users), activity logs (logs), support tickets
   (tickets) and the settings and algorithm switches (settings/app).
   A change updates memory first and is saved in the background;
   if a save fails, the notice at the bottom of the dashboard says
   so. Passwords are handled by Firebase Auth and can never be
   read back. Simulations come from the real history of every
   account (see helpers.js).
========================================================= */

import {
    getAlgorithm,
    getAllAlgorithms,
    loadAlgorithmSwitches,
    onAlgorithmSwitch
} from "../data/algorithms";

import {
    createAccountAsAdmin,
    fetchUsers,
    sendResetEmail,
    updateUserFields
} from "../firebase/authService";

import {
    deleteLogDocs,
    deleteTicketDoc,
    fetchLogs,
    fetchSettings,
    fetchTickets,
    saveLogDoc,
    saveSettingsDoc,
    updateTicketDoc
} from "../firebase/adminDataService";

import {
    deleteSimulationOf,
    getAllHistories,
    getProfile,
    reportSyncProblem
} from "./helpers";


const MAX_LOGS = 200;

const SAVE_PROBLEM = "Could not save. Check your connection and the Firestore rules.";

const makeId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* runs a save in the background and reports a failure */

function background(task) {
    const failed = (error) => {
        console.error("Save failed:", error);
        reportSyncProblem(SAVE_PROBLEM);
    };

    try {
        Promise.resolve(task()).catch(failed);
    } catch (error) {
        failed(error);
    }
}


/* =========================================================
   SETTINGS AND ALGORITHM SWITCHES (settings/app)
========================================================= */

const DEFAULT_SETTINGS = {
    siteName: "Schedulify",
    supportEmail: "support@schedulify.com",
    defaultQuantum: 2,
    maxProcesses: 20,
    allowSignups: true,
    maintenance: false
};

let settingsCache = { ...DEFAULT_SETTINGS };
let switches = {};
let settingsPromise = null;

/* Anyone can read the settings, so this also runs for visitors who
   are not logged in. A failure keeps the defaults. */

export async function loadSettings() {
    try {
        const data = await fetchSettings();

        if (data) {
            const { algorithms, ...plain } = data;

            settingsCache = { ...DEFAULT_SETTINGS, ...plain };
            switches =
                algorithms && typeof algorithms === "object" ? algorithms : {};
        }

        loadAlgorithmSwitches(switches);
    } catch (error) {
        console.error("Could not load settings:", error);
    }
}

/* Loads once, then reuses the result */

export function ensureSettings() {
    if (!settingsPromise) settingsPromise = loadSettings();

    return settingsPromise;
}

export const getSettings = () => ({ ...settingsCache });

function persistSettings() {
    background(() =>
        saveSettingsDoc({ ...settingsCache, algorithms: switches })
    );
}

/* every algorithm on/off change is saved with the settings */

onAlgorithmSwitch((map) => {
    switches = map;
    persistSettings();
});

export function saveSettings(settings) {
    const next = {};

    Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        next[key] = key in settings ? settings[key] : settingsCache[key];
    });

    settingsCache = next;

    persistSettings();

    addLog("Updated settings", "System settings saved");
}

/* Puts every setting and algorithm switch back to its default.
   Returns an error message, or null on success. */

export async function resetAdminData() {
    settingsCache = { ...DEFAULT_SETTINGS };
    switches = {};

    loadAlgorithmSwitches({});

    try {
        await saveSettingsDoc({ ...settingsCache, algorithms: {} });
    } catch {
        return SAVE_PROBLEM;
    }

    return null;
}


/* =========================================================
   ACTIVITY LOGS (logs collection, newest first)
========================================================= */

let logsCache = [];

export const getLogs = () => [...logsCache];

export function addLog(action, detail = "", actor = "Admin") {
    const who = actor === "Admin" ? getProfile().name || "Admin" : actor;

    const entry = {
        id: makeId(),
        actor: who,
        action,
        detail,
        createdAt: new Date().toISOString()
    };

    const all = [entry, ...logsCache];
    const dropped = all.slice(MAX_LOGS);

    logsCache = all.slice(0, MAX_LOGS);

    background(() => saveLogDoc(entry));

    if (dropped.length > 0) {
        background(() => deleteLogDocs(dropped.map((item) => item.id)));
    }
}

export function clearLogs() {
    const ids = logsCache.map((item) => item.id);

    logsCache = [];

    if (ids.length > 0) background(() => deleteLogDocs(ids));

    addLog("Cleared logs", "All earlier entries removed");
}


/* =========================================================
   ACCOUNTS (Firestore "users" collection)
========================================================= */

let usersCache = [];

/* Called when an admin signs in, and by the Refresh button */

export async function loadAdminUsers() {
    usersCache = await fetchUsers();
}

/* Logs and tickets, loaded when an admin signs in */

export async function loadAdminExtras() {
    const [logs, tickets] = await Promise.all([fetchLogs(), fetchTickets()]);

    logsCache = logs;
    ticketsCache = tickets;
}

/* Removed accounts stay in the database but are hidden here */

export const getUsers = () =>
    usersCache.filter((user) => user.status !== "deleted");

/* Every account, including removed ones (for the Deleted tab) */

export const getAllUsers = () => usersCache;

export const findUserById = (id) =>
    usersCache.find((user) => user.id === id) || null;

/* A starting password the admin can change before saving */

export const suggestPassword = () =>
    `user${String(Math.floor(1000 + Math.random() * 9000))}`;

/* Returns { ok: true, user } or { ok: false, field, error } */

export async function addUser({ name, email, password, role = "user" }) {
    const result = await createAccountAsAdmin({
        name: name.trim(),
        email: email.trim(),
        password,
        role
    });

    if (!result.ok) return result;

    usersCache = [result.user, ...usersCache];

    addLog("Added user", `${result.user.name} (${result.user.email})`);

    return result;
}

/* The functions below return an error message, or null on success. */

async function saveUser(id, fields) {
    try {
        await updateUserFields(id, fields);
    } catch {
        return SAVE_PROBLEM;
    }

    usersCache = usersCache.map((user) =>
        user.id === id ? { ...user, ...fields } : user
    );

    return null;
}

export async function sendUserReset(id) {
    const target = findUserById(id);

    if (!target) return "User not found.";

    const problem = await sendResetEmail(target.email);

    if (!problem) addLog("Sent password reset", target.name);

    return problem;
}

export async function setUserStatus(id, status) {
    const target = findUserById(id);

    if (!target) return "User not found.";

    if (target.role === "admin" && status === "blocked") {
        return "Admin accounts cannot be blocked.";
    }

    const problem = await saveUser(id, { status });

    if (problem) return problem;

    addLog(status === "blocked" ? "Blocked user" : "Unblocked user", target.name);

    return null;
}

export async function setUserRole(id, role) {
    const target = findUserById(id);

    if (!target) return "User not found.";

    const admins = getUsers().filter((user) => user.role === "admin").length;

    if (target.role === "admin" && role === "user" && admins <= 1) {
        return "There must be at least one admin.";
    }

    const problem = await saveUser(id, { role });

    if (problem) return problem;

    addLog("Changed role", `${target.name} is now ${role}`);

    return null;
}

/* The account is marked removed: it cannot log in and disappears from
   the main list. The admin can bring it back from the Deleted tab. */

export async function deleteUser(id) {
    const target = findUserById(id);

    if (!target) return "User not found.";

    if (target.role === "admin") {
        return "Admin accounts cannot be deleted.";
    }

    const problem = await saveUser(id, { status: "deleted" });

    if (problem) return problem;

    addLog("Deleted user", target.name);

    return null;
}

export async function restoreUser(id) {
    const target = findUserById(id);

    if (!target) return "User not found.";

    const problem = await saveUser(id, { status: "active" });

    if (problem) return problem;

    addLog("Restored user", target.name);

    return null;
}


/* ---------- simulations (real runs from every account) ---------- */

export function getAllSimulations() {
    const users = getUsers();

    const nameOf = (id) =>
        (users.find((user) => user.id === id) || {}).name || "Deleted user";

    const sims = [];

    getAllHistories().forEach(({ ownerId, records }) => {
        records.forEach((record) => {
            sims.push({
                id: record.id,
                ownerId,
                userName: nameOf(ownerId),
                algorithm: record.algorithm,
                processCount: record.processes.length,
                avgWaiting: record.summary.avgWaiting,
                avgTurnaround: record.summary.avgTurnaround,
                createdAt: record.createdAt
            });
        });
    });

    return sims.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function deleteAdminSimulation(sim) {
    deleteSimulationOf(sim.ownerId, sim.id);

    const algorithm = getAlgorithm(sim.algorithm);

    addLog(
        "Deleted simulation",
        `${sim.userName}, ${algorithm ? algorithm.short : sim.algorithm}`
    );
}

export function getAlgorithmStats(sims) {
    return getAllAlgorithms().map((algorithm) => {
        const mine = sims.filter((sim) => sim.algorithm === algorithm.key);

        const average = (field) =>
            mine.length > 0
                ? mine.reduce((sum, sim) => sum + sim[field], 0) / mine.length
                : 0;

        return {
            key: algorithm.key,
            short: algorithm.short,
            name: algorithm.name,
            count: mine.length,
            avgWaiting: average("avgWaiting"),
            avgTurnaround: average("avgTurnaround")
        };
    });
}


/* =========================================================
   SUPPORT TICKETS (tickets collection, newest first)
========================================================= */

let ticketsCache = [];

export const getTickets = () => [...ticketsCache];

export function setTicketStatus(id, status) {
    const target = ticketsCache.find((ticket) => ticket.id === id);

    if (!target) return;

    ticketsCache = ticketsCache.map((ticket) =>
        ticket.id === id ? { ...ticket, status } : ticket
    );

    background(() => updateTicketDoc(id, { status }));

    addLog(
        status === "resolved" ? "Resolved ticket" : "Reopened ticket",
        target.subject
    );
}

export function deleteTicket(id) {
    const target = ticketsCache.find((ticket) => ticket.id === id);

    if (!target) return;

    ticketsCache = ticketsCache.filter((ticket) => ticket.id !== id);

    background(() => deleteTicketDoc(id));

    addLog("Deleted ticket", target.subject);
}