import { Moon, Sun } from "lucide-react";

import { useTheme } from "../../context/ThemeContext";


export default function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();

    const toLight = theme === "dark";

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={toLight ? "Switch to light theme" : "Switch to dark theme"}
            title={toLight ? "Light theme" : "Dark theme"}
        >
            {toLight ? <Sun size={18} /> : <Moon size={18} />}
        </button>
    );
}