import { useState, useEffect } from "react"
import Modal from "@/components/ui/modal"
import Button from "@/components/ui/button"
import { invoke, listen } from "@/lib/electron"
import useLanguageStore from "@/store/languageStore"
import { toast } from "react-toastify"

type Status = "available" | "downloading" | "downloaded"

export default function UpdateManager(): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [version, setVersion] = useState("")
  const [status, setStatus] = useState<Status>("available")
  const [percent, setPercent] = useState(0)
  const isPt = useLanguageStore((state) => state.language === "pt")

  useEffect(() => {
    const stops = [
      listen("updater:available", (payload) => {
        setVersion(payload?.version ?? "")
        // Checking again must not discard a download that is running or finished.
        setStatus((current) => (current === "available" ? "available" : current))
        setOpen(true)
      }),
      listen("updater:download-progress", (payload) =>
        setPercent(Math.max(0, Math.min(100, payload?.percent || 0))),
      ),
      listen("updater:downloaded", () => {
        setStatus("downloaded")
        setOpen(true)
      }),
    ]
    return () => stops.forEach((stop) => stop())
  }, [])

  const showError = (error?: string): void => {
    toast.error(`${isPt ? "Erro na atualização" : "Update error"}: ${error ?? ""}`)
  }

  const handleUpdate = async (): Promise<void> => {
    if (status === "downloaded") {
      const result = await invoke({ channel: "updater:install" })
      if (!result.ok) showError(result.error)
      return
    }
    setPercent(0)
    setStatus("downloading")
    const result = await invoke({ channel: "updater:download" })
    if (result.ok) return
    setStatus("available")
    showError(result.error)
  }

  const progress = Math.floor(percent)
  const text = {
    available: isPt
      ? "Uma nova versão do AGB está disponível no GitHub."
      : "A new AGB version is available on GitHub.",
    downloading: isPt ? `Baixando atualização… ${progress}%` : `Downloading update… ${progress}%`,
    downloaded: isPt
      ? "A atualização foi baixada. Reinicie o AGB para instalar."
      : "The update has been downloaded. Restart AGB to install it.",
  }[status]
  const action = {
    available: isPt ? "Atualizar agora" : "Update now",
    downloading: isPt ? "Baixando…" : "Downloading…",
    downloaded: isPt ? "Reiniciar e instalar" : "Restart and install",
  }[status]

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      label={isPt ? "Atualização disponível" : "Update available"}
    >
      <div className="bg-agb-card border border-agb-border rounded-2xl p-5 shadow-xl max-w-lg w-full">
        <h2 className="text-xl font-semibold mb-2 text-agb-primary">
          {isPt ? "Atualização disponível" : "Update available"}
          {version ? ` (${version})` : ""}
        </h2>
        <p className="mb-6 text-agb-text">{text}</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {status === "downloading"
              ? isPt
                ? "Continuar em segundo plano"
                : "Continue in background"
              : isPt
                ? "Mais tarde"
                : "Later"}
          </Button>
          <Button onClick={handleUpdate} disabled={status === "downloading"}>
            {action}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
