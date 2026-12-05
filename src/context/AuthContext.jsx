import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    loginWithEmail,
    logoutUser,
    signupWithEmail,
    watchAuth
} from "../firebase/authService";

import {
    clearSession,
    rememberEmail,
    sessionExpired,
    touchSession
} from "../firebase/session";

import {
    ensureSettings,
    getSettings,
    loadAdminExtras,
    loadAdminUsers
} from "../utils/adminData";

import {
    loadAllHistories,
    loadUserData,
    reportSyncProblem,
    setStorageOwner
} from "../utils/helpers";


export const AuthContext = createContext(null);


/* Accounts and sessions are handled by Firebase Auth. This context
   keeps the signed-in user for the pages and loads that user's data
   from Firestore before the dashboard opens (an admin also gets the
   users list, every user's runs, the logs and the tickets).
   The settings load for everyone, even visitors who are not logged in.
   loading is true until Firebase has restored the session.
   A saved login older than 10 minutes is signed out (session.js). */

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const begin = useCallback((next) => {
        setStorageOwner(next.id);
        setUser(next);
    }, []);

    const prepare = useCallback(async (next) => {
        const jobs = [loadUserData(next), ensureSettings()];

        if (next.role === "admin") {
            jobs.push(loadAdminUsers(), loadAllHistories(), loadAdminExtras());
        }

        const results = await Promise.allSettled(jobs);

        results.forEach((result) => {
            if (result.status === "rejected") {
                console.error("Could not load saved data:", result.reason);
                reportSyncProblem(
                    "Some saved data could not be loaded. Check your connection and refresh the page."
                );
            }
        });
    }, []);

    /* start loading the settings as soon as the app opens */

    useEffect(() => {
        ensureSettings();
    }, []);

    useEffect(
        () =>
            watchAuth(async (found) => {
                let next = found;

                if (next && sessionExpired()) {
                    clearSession();

                    try {
                        await logoutUser();
                    } catch {
                        /* ignore */
                    }

                    next = null;
                }

                /* under maintenance, only admins stay signed in */

                if (next) {
                    await ensureSettings();

                    if (next.role !== "admin" && getSettings().maintenance) {
                        try {
                            await logoutUser();
                        } catch {
                            /* ignore */
                        }

                        next = null;
                    }
                }

                if (next) {
                    await prepare(next);
                    begin(next);
                } else {
                    setStorageOwner(null);
                    setUser(null);
                }

                setLoading(false);
            }),
        [begin, prepare]
    );

    /* while the app is open, keep the "last active" time fresh */

    useEffect(() => {
        if (!user) return undefined;

        touchSession();

        const timer = setInterval(touchSession, 15000);

        window.addEventListener("pagehide", touchSession);

        return () => {
            clearInterval(timer);
            window.removeEventListener("pagehide", touchSession);
        };
    }, [user]);

    /* Each action returns { ok: true, user } or
       { ok: false, field, error } so forms can show the message. */

    const login = useCallback(
        async (email, password, remember) => {
            const result = await loginWithEmail(email, password);

            if (!result.ok) return result;

            await ensureSettings();

            if (getSettings().maintenance && result.user.role !== "admin") {
                await logoutUser();

                return {
                    ok: false,
                    field: "password",
                    error: "The site is under maintenance."
                };
            }

            rememberEmail(email, remember);
            touchSession();

            await prepare(result.user);
            begin(result.user);

            return result;
        },
        [begin, prepare]
    );

    const signup = useCallback(
        async (name, email, password) => {
            await ensureSettings();

            if (!getSettings().allowSignups) {
                return {
                    ok: false,
                    field: "agreed",
                    error: "Sign-ups are turned off."
                };
            }

            const result = await signupWithEmail(
                name.trim(),
                email.trim(),
                password
            );

            if (result.ok) {
                touchSession();

                await prepare(result.user);
                begin(result.user);
            }

            return result;
        },
        [begin, prepare]
    );

    const logout = useCallback(async () => {
        clearSession();
        setStorageOwner(null);
        setUser(null);

        try {
            await logoutUser();
        } catch {
            /* the screen is already signed out */
        }
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, signup, logout }),
        [user, loading, login, signup, logout]
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}