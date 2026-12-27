import RootDiv from "@/components/rootdiv"
import { useEffect, useState } from "react"
import jsonData from "../../../../package.json"
import { invoke } from "@/lib/electron"
import Button from "@/components/ui/button"
import ConfirmModal from "@/components/ConfirmModal"
import Toggle from "@/components/ui/Toggle"
import { toast } from "react-toastify"
import Card from "@/components/ui/Card"
import { DonateContent } from "@/components/DonateModal"
import { FeedbackContent } from "@/components/FeedbackModal"
import useLanguageStore, { availableLanguages } from "@/store/languageStore"
import { useThemeStore, type Theme } from "@/lib/theme"
import { Sun, Moon, Laptop } from "lucide-react"

const themes: { key: string; value: Theme; icon: typeof Sun }[] = [
  { key: "themeSystem", value: "system", icon: Laptop },
  { key: "themeDark", value: "dark", icon: Moon },
  { key: "themeLight", value: "light", icon: Sun },
]

function Settings() {
  const { language, setLanguage, t } = useLanguageStore()
  const { theme, setTheme } = useThemeStore()
  const [checking, setChecking] = useState(false)
  const [trayEnabled, setTrayEnabled] = useState(false)
  const [trayLoading, setTrayLoading] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const isPt = language === "pt"

  const checkForUpdates = async (): Promise<void> => {
    setChecking(true)
    const result = await invoke({ channel: "updater:check" }).finally(() => setChecking(false))
    if (!result.ok) {
      toast.error(
        `${isPt ? "Não foi possível verificar atualizações" : "Could not check for updates"}: ${result.error}`,
      )
    } else if (!result.updateInfo) {
      toast.success(isPt ? "Você já possui a versão mais recente." : "You're up to date")
    }
    // When there is an update, UpdateManager opens its own window.
  }

  const deleteLegacyBackups = async (): Promise<void> => {
    setDeleting(true)
    const result = await invoke({ channel: "delete-old-agb-backups" }).finally(() => {
      setDeleting(false)
      setDeleteModalOpen(false)
    })
    if (!result.success) {
      toast.error(
        `${isPt ? "Não foi possível excluir" : "Could not delete"}: ${result.error ?? ""}`,
      )
    } else if (result.deleted) {
      toast.success(isPt ? "Backups antigos excluídos." : "Old backups deleted.")
    } else {
      toast.info(isPt ? "Não havia backups antigos." : "There were no old backups.")
    }
  }

  const openLogs = async (): Promise<void> => {
    const result = await invoke({ channel: "open-log-folder" })
    if (!result.success) toast.error(result.error)
  }

  useEffect(() => {
    invoke({ channel: "tray:get" }).then((status) => setTrayEnabled(status))
  }, [])

  const clearCache = async (): Promise<void> => {
    const result = await invoke({ channel: "clear-agb-cache" })
    for (const key of ["systemInfo", "tweakInfo", "activeTweaks"]) {
      localStorage.removeItem(`agb:${key}`)
    }
    if (result.success) {
      toast.success(isPt ? "Cache do AGB limpo com sucesso!" : "AGB cache cleared successfully!")
    } else {
      toast.warning(
        `${isPt ? "Parte do cache não pôde ser limpa" : "Part of the cache could not be cleared"}: ${result.error}`,
      )
    }
  }

  const handleToggleTray = async (enabled: boolean): Promise<void> => {
    setTrayLoading(true)
    try {
      setTrayEnabled(await invoke({ channel: "tray:set", payload: enabled }))
    } finally {
      setTrayLoading(false)
    }
  }

  return (
    <>
      <ConfirmModal
        open={deleteModalOpen}
        title={t("deleteLegacyBackupsTitle")}
        confirmLabel={t("delete")}
        danger
        busy={deleting}
        onConfirm={deleteLegacyBackups}
        onClose={() => setDeleteModalOpen(false)}
      >
        {t("deleteLegacyBackupsConfirm")}
      </ConfirmModal>
      <RootDiv>
        <div className="w-full pb-16">
          <div className="space-y-8">
            <SettingSection title={t("appearance")}>
              <SettingCard>
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-agb-text">{t("theme")}</h3>
                  <div className="grid grid-cols-1 @lg:grid-cols-3 gap-3 max-w-lg">
                    {themes.map((tItem) => {
                      const ThemeIcon = tItem.icon
                      const isSelected = theme === tItem.value
                      return (
                        <label
                          key={tItem.value}
                          className={`has-focus-visible:outline-2 has-focus-visible:outline-agb-primary flex items-center justify-center gap-2.5 cursor-pointer p-3 rounded-xl border transition-all duration-150 active:scale-95 ${
                            isSelected
                              ? "border-agb-primary bg-agb-primary/10 text-agb-primary font-semibold shadow-xs"
                              : "border-agb-border bg-agb-card text-agb-text-secondary hover:border-agb-border-secondary hover:text-agb-text"
                          }`}
                        >
                          <input
                            type="radio"
                            name="theme"
                            value={tItem.value}
                            checked={isSelected}
                            onChange={() => setTheme(tItem.value)}
                            className="sr-only"
                          />
                          <ThemeIcon className="w-4 h-4" />
                          <span className="text-sm">{t(tItem.key)}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              </SettingCard>
            </SettingSection>

            <SettingSection title={t("language")}>
              <SettingCard>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-medium text-agb-text mb-1">{t("language")}</h3>
                    <p className="text-sm text-agb-text-secondary">{t("languageDesc")}</p>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    {availableLanguages.map((langItem) => (
                      <button
                        key={langItem.code}
                        type="button"
                        aria-pressed={language === langItem.code}
                        onClick={() => setLanguage(langItem.code)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 cursor-pointer active:scale-95 ${
                          language === langItem.code
                            ? "border-agb-primary bg-agb-primary/10 text-agb-text font-semibold shadow-sm"
                            : "border-agb-border bg-agb-card text-agb-text-secondary hover:border-agb-border-secondary hover:text-agb-text"
                        }`}
                      >
                        <span className="text-2xl" aria-hidden="true">
                          {langItem.flag}
                        </span>
                        <span className="text-sm">{langItem.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </SettingCard>
            </SettingSection>

            <SettingSection title={t("updates")}>
              <SettingCard>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-agb-text mb-0.5">
                      AGB — Advanced Gaming Booster
                    </h3>
                    <p className="text-xs text-agb-text-secondary">
                      {language === "pt"
                        ? "Verificar atualizações do aplicativo no GitHub"
                        : "Check for application updates on GitHub"}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={checkForUpdates}
                    disabled={checking}
                  >
                    {checking
                      ? language === "pt"
                        ? "Verificando..."
                        : "Checking..."
                      : t("checkForUpdates")}
                  </Button>
                </div>
              </SettingCard>
            </SettingSection>

            <SettingSection title={t("dataManagement")}>
              <SettingCard>
                <div className="flex flex-col @lg:flex-row @lg:items-center justify-between gap-3 mb-4 pb-4 border-b border-agb-border/40">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-agb-text mb-0.5">
                      {t("legacyBackups")}
                    </h3>
                    <p className="text-xs text-agb-text-secondary">{t("legacyBackupsDesc")}</p>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => setDeleteModalOpen(true)}>
                    {t("deleteBackups")}
                  </Button>
                </div>
                <div className="flex flex-col @lg:flex-row @lg:items-center justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-agb-text mb-0.5">
                      {t("clearCache")}
                    </h3>
                    <p className="text-xs text-agb-text-secondary">{t("clearCacheDesc")}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" onClick={clearCache}>
                      {t("clearCacheBtn")}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={openLogs}>
                      {language === "pt" ? "Abrir Pasta de Logs" : "Open Log Folder"}
                    </Button>
                  </div>
                </div>
              </SettingCard>
            </SettingSection>

            <SettingSection title={language === "pt" ? "Outros" : "Other"}>
              <SettingCard>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base font-medium text-agb-text mb-1">
                      {language === "pt" ? "Ícone na Bandeja do Sistema (Tray)" : "Show tray icon"}
                    </h3>
                    <p className="text-sm text-agb-text-secondary">
                      {language === "pt"
                        ? "Ao fechar a janela, o AGB continua aberto na bandeja, ao lado do relógio."
                        : "When you close the window, AGB stays open in the tray, next to the clock."}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Toggle
                      label={isPt ? "Ícone na bandeja do sistema" : "Tray icon"}
                      checked={trayEnabled}
                      onChange={handleToggleTray}
                      disabled={trayLoading}
                    />
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        trayEnabled
                          ? "text-green-400 bg-green-400/10"
                          : "text-agb-text-secondary bg-agb-border-secondary/20"
                      }`}
                    >
                      {trayEnabled ? t("enabled") : t("disabled")}
                    </span>
                  </div>
                </div>
              </SettingCard>
            </SettingSection>

            <SettingSection title={language === "pt" ? "Apoiar o Projeto" : "Support the Project"}>
              <SettingCard>
                <DonateContent />
              </SettingCard>
            </SettingSection>

            <SettingSection
              title={
                language === "pt"
                  ? "Bugs e Solicitações (GitHub)"
                  : "Bugs & Feature Requests (GitHub)"
              }
            >
              <SettingCard>
                <FeedbackContent />
              </SettingCard>
            </SettingSection>

            <SettingSection title={language === "pt" ? "Sobre" : "About"}>
              <SettingCard>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-agb-text mb-1">
                      AGB - Advanced Gaming Booster
                    </h3>
                    <p className="text-sm text-agb-text-secondary">
                      {t("version")} {jsonData.version}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm text-agb-text-secondary">
                        © {new Date().getFullYear()} AGB —{" "}
                        {language === "pt"
                          ? "Desenvolvido por Victor Salles"
                          : "Developed by Victor Salles"}
                      </p>
                    </div>
                  </div>
                </div>
              </SettingCard>
            </SettingSection>
          </div>
        </div>
      </RootDiv>
    </>
  )
}
const SettingCard = ({ children }: { children: React.ReactNode }): React.ReactElement => (
  <Card className="p-4.5 rounded-xl">{children}</Card>
)

const SettingSection = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}): React.ReactElement => (
  <div className="space-y-3">
    <h2 className="text-sm font-bold uppercase tracking-wider text-agb-text flex items-center gap-2">
      <span className="w-1.5 h-3.5 rounded-full bg-agb-primary inline-block"></span>
      {title}
    </h2>
    {children}
  </div>
)
export default Settings
