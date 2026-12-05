import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    writeBatch
} from "firebase/firestore";

import { db } from "./firebase";


/* Settings: one document, settings/app. Logs: logs/{id}.
   Tickets: tickets/{id}. */

/* Firestore refuses undefined values, so data goes through JSON first */

const clean = (value) => JSON.parse(JSON.stringify(value));

const withId = (item) => ({ id: item.id, ...item.data() });

const newestFirst = (list) =>
    [...list].sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );

const settingsRef = () => doc(db, "settings", "app");


/* ---------- settings ---------- */

export async function fetchSettings() {
    const snap = await getDoc(settingsRef());

    return snap.exists() ? snap.data() : null;
}

export const saveSettingsDoc = (settings) =>
    setDoc(settingsRef(), clean(settings));


/* A batch holds up to 500 changes, so large deletes are split */

async function deleteMany(refs) {
    for (let start = 0; start < refs.length; start += 400) {
        const batch = writeBatch(db);

        refs.slice(start, start + 400).forEach((ref) => batch.delete(ref));

        await batch.commit();
    }
}


/* ---------- logs ---------- */

export async function fetchLogs() {
    const snap = await getDocs(collection(db, "logs"));

    return newestFirst(snap.docs.map(withId));
}

export function saveLogDoc(entry) {
    const { id, ...data } = entry;

    return setDoc(doc(db, "logs", id), clean(data));
}

export const deleteLogDocs = (ids) =>
    deleteMany(ids.map((id) => doc(db, "logs", id)));


/* ---------- tickets ---------- */

export async function fetchTickets() {
    const snap = await getDocs(collection(db, "tickets"));

    return newestFirst(snap.docs.map(withId));
}

export const updateTicketDoc = (id, fields) =>
    updateDoc(doc(db, "tickets", id), clean(fields));

export const deleteTicketDoc = (id) =>
    deleteMany([doc(db, "tickets", id)]);