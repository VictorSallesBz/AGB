import { create } from "zustand"

/**
 * What Windows reports about the network. No server is contacted, and nothing is blocked while
 * offline: the DNS page is exactly what someone with a broken DNS needs to open.
 */
const useOnlineStore = create<{ online: boolean }>(() => ({ online: navigator.onLine }))

window.addEventListener("online", () => useOnlineStore.setState({ online: true }))
window.addEventListener("offline", () => useOnlineStore.setState({ online: false }))

export default useOnlineStore
