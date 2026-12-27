import { create } from "zustand"

export type Theme = "system" | "dark" | "light"

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)")

function readTheme(): Theme {
  const stored = localStorage.getItem("theme")
  if (stored === "dark" || stored === "light") return stored
  // Themes of old versions, all of them dark.
  if (stored === "gray" || stored === "purple" || stored === "classic") return "dark"
  return "system"
}

const resolve = (theme: Theme): "dark" | "light" =>
  theme === "system" ? (darkQuery.matches ? "dark" : "light") : theme

interface ThemeState {
  theme: Theme
  resolved: "dark" | "light"
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: readTheme(),
  resolved: resolve(readTheme()),
  setTheme: (theme) => {
    localStorage.setItem("theme", theme)
    set({ theme, resolved: resolve(theme) })
  },
}))

function applyToDocument({ resolved }: ThemeState): void {
  document.documentElement.classList.remove("dark", "light")
  document.documentElement.classList.add(resolved)
}

darkQuery.addEventListener("change", () =>
  useThemeStore.setState(({ theme }) => ({ resolved: resolve(theme) })),
)
useThemeStore.subscribe(applyToDocument)
applyToDocument(useThemeStore.getState())
