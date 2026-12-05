import { getApp, getApps, initializeApp } from "firebase/app";

import {
    browserLocalPersistence,
    createUserWithEmailAndPassword,
    getAuth,
    onAuthStateChanged,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
} from "firebase/auth";

import {
    Timestamp,
    collection,
    doc,
    getDoc,
    getDocs,
    serverTimestamp,
    setDoc,
    updateDoc
} from "firebase/firestore";

import { app, auth, db } from "./firebase";


const profileRef = (uid) => doc(db, "users", uid);

const quietSignOut = () => signOut(auth).catch(() => {});

const statusOf = (value) =>
    value === "blocked" || value === "deleted" ? value : "active";

const STATUS_MESSAGE = {
    blocked: "This account has been blocked.",
    deleted: "This account has been removed."
};

const toUser = (uid, data) => ({
    id: uid,
    name: data.name,
    email: data.email,
    role: data.role === "admin" ? "admin" : "user",
    status: statusOf(data.status)
});

const iso = (value) => {
    if (value && typeof value.toDate === "function") {
        return value.toDate().toISOString();
    }

    return typeof value === "string" ? value : new Date(0).toISOString();
};


/* While login or signup runs, the session listener stays quiet, so the
   two never fight over the same account. */

let working = false;


/* Reads the profile document. It never writes, so the session listener
   cannot create a wrong profile by accident. */

async function readProfile(fbUser) {
    const snap = await getDoc(profileRef(fbUser.uid));
    const data = snap.exists() ? snap.data() : null;

    return {
        exists: Boolean(data),
        user: toUser(fbUser.uid, {
            name:
                (data && data.name) ||
                fbUser.displayName ||
                String(fbUser.email).split("@")[0],
            email: (data && data.email) || fbUser.email,
            role: data && data.role,
            status: data && data.status
        })
    };
}

const createProfile = (uid, name, email) =>
    setDoc(profileRef(uid), {
        name,
        email,
        role: "user",
        status: "active",
        joinedAt: serverTimestamp()
    });


/* Every action returns { ok: true, user } or { ok: false, field, error },
   so the forms can show the message under the right field. */

function failure(error, loginForm) {
    const code = error && error.code;
    const generic = loginForm ? "password" : "agreed";

    switch (code) {
        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-login-credentials":
            return { ok: false, field: "password", error: "Incorrect email or password." };

        case "auth/email-already-in-use":
            return { ok: false, field: "email", error: "This email is already registered." };

        case "auth/invalid-email":
            return { ok: false, field: "email", error: "Enter a valid email address." };

        case "auth/weak-password":
            return { ok: false, field: "password", error: "Use a longer password (at least 6 characters)." };

        case "auth/user-disabled":
            return { ok: false, field: generic, error: "This account has been blocked." };

        case "auth/too-many-requests":
            return { ok: false, field: generic, error: "Too many attempts. Wait a few minutes and try again." };

        case "auth/network-request-failed":
            return { ok: false, field: generic, error: "No connection. Check your internet and try again." };

        case "auth/operation-not-allowed":
            return { ok: false, field: generic, error: "Email sign-in is not enabled in Firebase." };

        case "permission-denied":
            return { ok: false, field: generic, error: "The database refused the request. Check the Firestore rules." };

        default:
            return { ok: false, field: generic, error: "Something went wrong. Try again." };
    }
}


/* =========================================================
   LOGIN, SIGNUP, SESSION
   The login is always kept on this device. How long it lasts after
   the tab closes is decided in session.js (10 minutes).
========================================================= */

export async function loginWithEmail(email, password) {
    working = true;

    try {
        await setPersistence(auth, browserLocalPersistence);

        const credential = await signInWithEmailAndPassword(auth, email, password);
        const { exists, user } = await readProfile(credential.user);

        if (user.status !== "active") {
            await quietSignOut();

            return {
                ok: false,
                field: "password",
                error: STATUS_MESSAGE[user.status]
            };
        }

        if (!exists) await createProfile(user.id, user.name, user.email);

        return { ok: true, user };
    } catch (error) {
        await quietSignOut();

        return failure(error, true);
    } finally {
        working = false;
    }
}


export async function signupWithEmail(name, email, password) {
    working = true;

    try {
        await setPersistence(auth, browserLocalPersistence);

        const credential = await createUserWithEmailAndPassword(auth, email, password);

        await updateProfile(credential.user, { displayName: name });
        await createProfile(credential.user.uid, name, credential.user.email);

        return {
            ok: true,
            user: toUser(credential.user.uid, {
                name,
                email: credential.user.email,
                role: "user",
                status: "active"
            })
        };
    } catch (error) {
        await quietSignOut();

        return failure(error, false);
    } finally {
        working = false;
    }
}


export const logoutUser = () => signOut(auth);


/* Calls back with the signed-in user, or null. This restores the
   session after a page reload. */

export function watchAuth(callback) {
    return onAuthStateChanged(auth, async (fbUser) => {
        if (working) return;

        if (!fbUser) {
            callback(null);
            return;
        }

        try {
            const { user } = await readProfile(fbUser);

            if (user.status !== "active") {
                await quietSignOut();
                callback(null);
                return;
            }

            callback(user);
        } catch {
            callback(null);
        }
    });
}


/* =========================================================
   FORGOT PASSWORD (public page)
   The page says the same thing whether or not the email has an
   account, so it cannot be used to find out who is registered.
========================================================= */

export async function requestPasswordReset(email) {
    try {
        await sendPasswordResetEmail(auth, email);

        return { ok: true };
    } catch (error) {
        const code = error && error.code;

        if (code === "auth/user-not-found") return { ok: true };

        if (code === "auth/invalid-email") {
            return { ok: false, error: "Enter a valid email address." };
        }

        if (code === "auth/too-many-requests") {
            return { ok: false, error: "Too many requests. Try again in a few minutes." };
        }

        if (code === "auth/network-request-failed") {
            return { ok: false, error: "No connection. Check your internet and try again." };
        }

        return { ok: false, error: "Could not send the email. Try again." };
    }
}


/* =========================================================
   ADMIN: accounts in the database
========================================================= */

/* Every account document, newest first */

export async function fetchUsers() {
    const snap = await getDocs(collection(db, "users"));

    return snap.docs
        .map((item) => {
            const data = item.data();

            return {
                id: item.id,
                name: data.name || "User",
                email: data.email || "",
                role: data.role === "admin" ? "admin" : "user",
                status: statusOf(data.status),
                joinedAt: iso(data.joinedAt)
            };
        })
        .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
}

export const updateUserFields = (uid, fields) =>
    updateDoc(profileRef(uid), fields);


/* An admin creates another person's login without being signed out:
   the account is made through a second, separate Firebase connection,
   then the profile document is saved by the admin. */

const HELPER_APP = "schedulify-account-helper";

export async function createAccountAsAdmin({
    name,
    email,
    password,
    role = "user",
    status = "active"
}) {
    try {
        const helper = getApps().some((item) => item.name === HELPER_APP)
            ? getApp(HELPER_APP)
            : initializeApp(app.options, HELPER_APP);

        const helperAuth = getAuth(helper);

        const credential = await createUserWithEmailAndPassword(
            helperAuth,
            email,
            password
        );

        await updateProfile(credential.user, { displayName: name });
        await signOut(helperAuth);

        const joined = new Date();
        const uid = credential.user.uid;

        await setDoc(profileRef(uid), {
            name,
            email: credential.user.email,
            role,
            status,
            joinedAt: Timestamp.fromDate(joined)
        });

        return {
            ok: true,
            user: {
                id: uid,
                name,
                email: credential.user.email,
                role,
                status,
                joinedAt: joined.toISOString()
            }
        };
    } catch (error) {
        return failure(error, false);
    }
}


/* Used by the admin. Returns an error message, or null on success */

export async function sendResetEmail(email) {
    try {
        await sendPasswordResetEmail(auth, email);

        return null;
    } catch (error) {
        const code = error && error.code;

        if (code === "auth/user-not-found") return "No account exists for this email.";
        if (code === "auth/too-many-requests") return "Too many requests. Try again later.";

        return "Could not send the email. Try again.";
    }
}