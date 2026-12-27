import { useState, useEffect } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { ToastContainer, Slide } from "react-toastify"
import "./App.css"
import TitleBar from "./components/titlebar"
import Nav from "./components/nav"
import NoAdmin from "./components/noAdmin"
import UpdateManager from "./components/updatemanager"
import Home from "./pages/Home"
import Tweaks from "./pages/Tweaks"
import Clean from "./pages/Clean"
import Performance from "./pages/Performance"
import Utilities from "./pages/Utilities"
import DNS from "./pages/DNS"
import Settings from "./pages/Settings"
import Backup from "./pages/Backup"
import Debloat from "./pages/Debloat"
import { invoke } from "./lib/electron"
import { useThemeStore } from "./lib/theme"
import useLanguageStore from "./store/languageStore"

function App(): React.ReactElement {
  const theme = useThemeStore((state) => state.resolved)
  const language = useLanguageStore((state) => state.language)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    localStorage.getItem("sidebarCollapsed") === "true",
  )
  const [adminStatus, setAdminStatus] = useState<boolean | null>(null)
  const [dismissedNoAdminModal, setDismissedNoAdminModal] = useState(false)

  useEffect(() => {
    document.documentElement.lang = language === "pt" ? "pt-BR" : "en"
  }, [language])

  useEffect(() => {
    invoke({ channel: "get-admin-status" })
      .then(setAdminStatus)
      .catch((error) => console.error("Failed to check administrator status:", error))
  }, [])

  const toggleSidebar = (): void => {
    localStorage.setItem("sidebarCollapsed", String(!sidebarCollapsed))
    setSidebarCollapsed(!sidebarCollapsed)
  }

  return (
    <div className="flex flex-col h-screen bg-agb-bg text-agb-text overflow-hidden">
      <NoAdmin
        open={adminStatus === false && !dismissedNoAdminModal}
        onClose={() => setDismissedNoAdminModal(true)}
      />
      <TitleBar
        onToggleSidebar={toggleSidebar}
        sidebarCollapsed={sidebarCollapsed}
        adminStatus={adminStatus}
      />
      <Nav collapsed={sidebarCollapsed} />
      <div className="flex flex-1 pt-[50px] h-[calc(100vh-50px)] overflow-hidden relative">
        <main
          className={`@container flex-1 h-full min-w-0 overflow-hidden p-6 pb-2 rounded-tl-2xl border-t border-l border-agb-border transition-all duration-300 ease-in-out ${sidebarCollapsed ? "ml-16" : "ml-52"}`}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/tweaks" element={<Tweaks />} />
            <Route path="/debloat" element={<Debloat />} />
            <Route path="/clean" element={<Clean />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/utilities" element={<Utilities />} />
            <Route path="/dns" element={<DNS />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <UpdateManager />
      <ToastContainer
        stacked
        limit={5}
        position="bottom-right"
        theme={theme}
        transition={Slide}
        hideProgressBar
        pauseOnFocusLoss={false}
      />
    </div>
  )
}

export default App
