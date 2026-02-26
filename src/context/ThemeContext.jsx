'use client'

import { createContext, useContext, useLayoutEffect, useState } from 'react'

const ThemeContext = createContext()

const VALID_THEMES = new Set(['light', 'dark'])

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState('light')

    const applyTheme = (nextTheme) => {
        const resolved = VALID_THEMES.has(nextTheme) ? nextTheme : 'light'
        setTheme(resolved)

        // Ensure we only have the active theme class on the document element
        document.documentElement.classList.remove('dark', 'light')
        document.documentElement.classList.add(resolved)

        localStorage.setItem('theme', resolved)
    }

    // useLayoutEffect runs before paint so we avoid a flash of incorrect theme
    useLayoutEffect(() => {
        const stored = localStorage.getItem('theme')

        // Remove any existing theme classes to ensure a single source of truth
        document.documentElement.classList.remove('dark', 'light')

        if (stored && VALID_THEMES.has(stored)) {
            setTheme(stored)
            document.documentElement.classList.add(stored)
        } else {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
            const defaultTheme = prefersDark ? 'dark' : 'light'
            setTheme(defaultTheme)
            document.documentElement.classList.add(defaultTheme)
        }
    }, [])

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light'
        applyTheme(newTheme)
    }

    return (
        <ThemeContext.Provider value={{ theme, setTheme: applyTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    )
}

export function useTheme() {
    const context = useContext(ThemeContext)
    if (!context) throw new Error("useTheme must be used within ThemeProvider")
    return context
}
