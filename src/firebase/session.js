/* The 10-minute session and the remembered email.
   While the app is open it saves "last active" every few seconds.
   When the app opens again, a saved login older than the limit is
   signed out and the visitor sees the landing page. */

const ACTIVE_KEY = "schedulify_last_active";
const EMAIL_KEY = "schedulify_remember_email";

export const SESSION_MINUTES = 10;

const LIMIT = SESSION_MINUTES * 60 * 1000;


export function touchSession() {
    try {
        localStorage.setItem(ACTIVE_KEY, String(Date.now()));
    } catch {
        /* ignore */
    }
}

/* A login with no saved time (made before this update) counts as expired */

export function sessionExpired() {
    try {
        const last = Number(localStorage.getItem(ACTIVE_KEY));

        return !last || Date.now() - last > LIMIT;
    } catch {
        return false;
    }
}

export function clearSession() {
    try {
        localStorage.removeItem(ACTIVE_KEY);
    } catch {
        /* ignore */
    }
}


/* "Remember me" keeps the email filled in on the login form */

export function getRememberedEmail() {
    try {
        return localStorage.getItem(EMAIL_KEY) || "";
    } catch {
        return "";
    }
}

export function rememberEmail(email, on) {
    try {
        if (on) {
            localStorage.setItem(EMAIL_KEY, email.trim());
        } else {
            localStorage.removeItem(EMAIL_KEY);
        }
    } catch {
        /* ignore */
    }
}