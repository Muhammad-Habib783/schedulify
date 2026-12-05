import {
    collection,
    collectionGroup,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    writeBatch
} from "firebase/firestore";

import { db } from "./firebase";


/* Everything lives under the user's own document:
   users/{uid}/history, users/{uid}/sets, users/{uid}/profile/main */

const historyCol = (uid) => collection(db, "users", uid, "history");
const setsCol = (uid) => collection(db, "users", uid, "sets");
const profileRef = (uid) => doc(db, "users", uid, "profile", "main");

/* Firestore refuses undefined values, so data goes through JSON first */

const clean = (value) => JSON.parse(JSON.stringify(value));

const withId = (item) => ({ id: item.id, ...item.data() });


/* One round trip: history, saved sets and the profile together */

export async function fetchUserData(uid) {
    const [history, sets, profile] = await Promise.all([
        getDocs(historyCol(uid)),
        getDocs(setsCol(uid)),
        getDoc(profileRef(uid))
    ]);

    return {
        history: history.docs.map(withId),
        sets: sets.docs.map(withId),
        profile: profile.exists() ? profile.data() : null
    };
}

export function saveHistoryDoc(uid, record) {
    const { id, ...data } = record;

    return setDoc(doc(historyCol(uid), id), clean(data));
}

export function saveSetDoc(uid, record) {
    const { id, ...data } = record;

    return setDoc(doc(setsCol(uid), id), clean(data));
}

/* A batch holds up to 500 changes, so large deletes are split */

async function deleteMany(refs) {
    for (let start = 0; start < refs.length; start += 400) {
        const batch = writeBatch(db);

        refs.slice(start, start + 400).forEach((ref) => batch.delete(ref));

        await batch.commit();
    }
}

export const deleteHistoryDocs = (uid, ids) =>
    deleteMany(ids.map((id) => doc(historyCol(uid), id)));

export const deleteSetDocs = (uid, ids) =>
    deleteMany(ids.map((id) => doc(setsCol(uid), id)));

export async function saveProfileDoc(uid, profile) {
    await setDoc(
        profileRef(uid),
        clean({
            name: profile.name,
            email: profile.email,
            course: profile.course
        })
    );

    /* the admin's user list shows the same name */

    try {
        await updateDoc(doc(db, "users", uid), { name: profile.name });
    } catch {
        /* the profile itself is already saved */
    }
}


/* Admin only: every user's runs, grouped by owner */

export async function fetchAllHistories() {
    const snap = await getDocs(collectionGroup(db, "history"));
    const groups = new Map();

    snap.docs.forEach((item) => {
        const ownerId = item.ref.parent.parent.id;

        if (!groups.has(ownerId)) groups.set(ownerId, []);

        groups.get(ownerId).push(withId(item));
    });

    return [...groups].map(([ownerId, records]) => ({ ownerId, records }));
}