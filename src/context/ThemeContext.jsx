import {
    createContext,
    useCallback,
    useContext,
    useLayoutEffect,
    useMemo,
    useState
} from "react";


/* New key: an old saved "light" from earlier testing is ignored,
   so everyone starts on dark until they pick light themselves. */

const THEME_KEY = "schedulify_theme_v2";

const ThemeContext = createContext(null);


function loadTheme() {
    try {
        const saved = localStorage.getItem(THEME_KEY);

        if (saved === "light" || saved === "dark") return saved;
    } catch {
        /* ignore */
    }

    return "dark";
}


export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState(loadTheme);

    /* Put the theme on <html>, so html, body and #root follow it too */

    useLayoutEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        document.documentElement.style.colorScheme = theme;
    }, [theme]);

    const setTheme = useCallback((next) => {
        setThemeState(next);

        try {
            localStorage.setItem(THEME_KEY, next);
        } catch {
            /* ignore */
        }
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme(theme === "dark" ? "light" : "dark");
    }, [theme, setTheme]);

    const value = useMemo(
        () => ({ theme, setTheme, toggleTheme }),
        [theme, setTheme, toggleTheme]
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}


export function useTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error("useTheme must be used inside ThemeProvider.");
    }

    return context;
}