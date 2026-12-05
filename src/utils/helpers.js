/* =========================================================
   PER-USER DATA
   History, saved process sets and the profile are stored in
   Firestore under the user's own id (users/{uid}/...).
   When someone signs in, loadUserData() copies them into
   memory, so every page keeps reading them instantly
   (getHistory() and so on). A change updates memory first and
   is then saved to Firestore in the background. If a save
   fails, the notice at the bottom of the dashboard says so.
   AuthContext calls setStorageOwner() on login and logout.
========================================================= */

import {
    deleteHistoryDocs,
    deleteSetDocs,
    fetchAllHistories,
    fetchUserData,
    saveHistoryDoc,
    saveProfileDoc,
    saveSetDoc
} from "../firebase/userDataService";


const MAX_HISTORY = 100;
const MAX_SETS = 50;

const SAVE_PROBLEM =
    "Something could not be saved to the database. Check your connection.";

let owner = "guest";
let account = null;
let historyCache = [];
let setsCache = [];
let profileCache = null;

/* admin only: every user's runs */

let allHistories = [];
let adminLoaded = false;

let lastProblem = "";


const makeId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const signedInOwner = () => (owner === "guest" ? null : owner);

const newestFirst = (list, field) =>
    [...list].sort((a, b) =>
        String(b[field] || "").localeCompare(String(a[field] || ""))
    );


/* ---------- problems (shown by SyncNotice) ---------- */

export function reportSyncProblem(message) {
    lastProblem = message;

    try {
        window.dispatchEvent(
            new CustomEvent("schedulify-sync-error", { detail: message })
        );
    } catch {
        /* ignore */
    }
}

export const getSyncProblem = () => lastProblem;

export function clearSyncProblem() {
    lastProblem = "";
}

/* runs a save in the background and reports a failure */

function sync(task) {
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


/* ---------- whose data is in memory ---------- */

export function setStorageOwner(id) {
    const next = id || "guest";

    if (next !== owner) {
        account = null;
        historyCache = [];
        setsCache = [];
        profileCache = null;
        allHistories = [];
        adminLoaded = false;
        lastProblem = "";
    }

    owner = next;
}

/* Called after login or signup, before the dashboard opens. The first
   time, the profile is created from the account's name and email. */

export async function loadUserData(user) {
    setStorageOwner(user.id);

    account = { name: user.name, email: user.email };

    const data = await fetchUserData(user.id);

    historyCache = newestFirst(data.history, "createdAt");
    setsCache = newestFirst(data.sets, "updatedAt");

    profileCache = data.profile
        ? { ...DEFAULT_PROFILE, ...data.profile }
        : null;

    if (!profileCache) {
        profileCache = { ...DEFAULT_PROFILE, ...account };
        saveProfileInBackground();
    }
}


/* =========================================================
   SIMULATION HISTORY (newest first)
========================================================= */

export const getHistory = () => [...historyCache];

export const getSimulation = (id) =>
    historyCache.find((record) => record.id === id) || null;

/* keeps the admin's own runs in the admin's all-runs list */

function mirrorToAdmin() {
    if (!adminLoaded || !signedInOwner()) return;

    allHistories = [
        ...allHistories.filter((group) => group.ownerId !== owner),
        { ownerId: owner, records: [...historyCache] }
    ];
}

export function saveSimulation({ algorithm, quantum, processes, result }) {
    const record = {
        id: makeId(),
        createdAt: new Date().toISOString(),
        algorithm,
        quantum,
        processes,
        summary: {
            avgWaiting: result.avgWaiting,
            avgTurnaround: result.avgTurnaround,
            avgResponse: result.avgResponse,
            utilization: result.utilization,
            totalTime: result.totalTime
        }
    };

    const all = [record, ...historyCache];
    const dropped = all.slice(MAX_HISTORY);
    const uid = signedInOwner();

    historyCache = all.slice(0, MAX_HISTORY);
    mirrorToAdmin();

    if (uid) {
        sync(() => saveHistoryDoc(uid, record));

        if (dropped.length > 0) {
            sync(() => deleteHistoryDocs(uid, dropped.map((item) => item.id)));
        }
    }

    return record;
}

export function deleteSimulation(id) {
    const uid = signedInOwner();

    historyCache = historyCache.filter((record) => record.id !== id);
    mirrorToAdmin();

    if (uid) sync(() => deleteHistoryDocs(uid, [id]));
}

export function clearHistory() {
    const uid = signedInOwner();
    const ids = historyCache.map((record) => record.id);

    historyCache = [];
    mirrorToAdmin();

    if (uid && ids.length > 0) sync(() => deleteHistoryDocs(uid, ids));
}


/* ---------- used by the admin dashboard ---------- */

/* Loaded when an admin signs in */

export async function loadAllHistories() {
    allHistories = await fetchAllHistories();
    adminLoaded = true;
}

/* Every account's history: [{ ownerId, records }] */

export const getAllHistories = () =>
    allHistories.map((group) => ({
        ownerId: group.ownerId,
        records: [...group.records]
    }));

export function deleteSimulationOf(ownerId, id) {
    allHistories = allHistories.map((group) =>
        group.ownerId === ownerId
            ? {
                  ...group,
                  records: group.records.filter((record) => record.id !== id)
              }
            : group
    );

    if (ownerId === owner) {
        historyCache = historyCache.filter((record) => record.id !== id);
    }

    sync(() => deleteHistoryDocs(ownerId, [id]));
}


/* =========================================================
   SAVED PROCESS SETS
========================================================= */

export const getProcessSets = () => [...setsCache];

export const getProcessSet = (id) =>
    setsCache.find((set) => set.id === id) || null;

export function saveProcessSet({ id, name, processes }) {
    const now = new Date().toISOString();
    const existing = id ? setsCache.find((set) => set.id === id) : null;

    const record = {
        id: existing ? existing.id : makeId(),
        name,
        processes,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now
    };

    const all = [record, ...setsCache.filter((set) => set.id !== record.id)];
    const dropped = all.slice(MAX_SETS);
    const uid = signedInOwner();

    setsCache = all.slice(0, MAX_SETS);

    if (uid) {
        sync(() => saveSetDoc(uid, record));

        if (dropped.length > 0) {
            sync(() => deleteSetDocs(uid, dropped.map((item) => item.id)));
        }
    }

    return record;
}

export function deleteProcessSet(id) {
    const uid = signedInOwner();

    setsCache = setsCache.filter((set) => set.id !== id);

    if (uid) sync(() => deleteSetDocs(uid, [id]));
}

export function clearProcessSets() {
    const uid = signedInOwner();
    const ids = setsCache.map((set) => set.id);

    setsCache = [];

    if (uid && ids.length > 0) sync(() => deleteSetDocs(uid, ids));
}


/* =========================================================
   PROFILE
========================================================= */

const DEFAULT_PROFILE = {
    name: "Student",
    email: "",
    course: "Operating Systems"
};

function saveProfileInBackground() {
    const uid = signedInOwner();
    const profile = profileCache;

    if (uid && profile) sync(() => saveProfileDoc(uid, profile));
}

export const getProfile = () => ({
    ...DEFAULT_PROFILE,
    ...(account || {}),
    ...(profileCache || {})
});

export function saveProfile(profile) {
    profileCache = {
        name: profile.name,
        email: profile.email,
        course: profile.course
    };

    saveProfileInBackground();

    /* lets the sidebar update straight away */

    window.dispatchEvent(new Event("schedulify-profile"));
}

/* The profile is created in loadUserData(); this only remembers the
   account's name and email for the first screen. */

export function ensureProfile(name, email) {
    if (!account) account = { name, email };
}


/* =========================================================
   FORMATTING
========================================================= */

export const formatAverage = (value) => Number(value).toFixed(2);

export const formatDate = (iso) =>
    new Date(iso).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

export const formatDay = (iso) =>
    new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short"
    });

export function greeting() {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";

    return "Good evening";
}