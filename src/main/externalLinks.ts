/** Other schemes (file:, ms-*, shell:) could start programs with administrator rights. */
export function isAllowedExternalUrl(url: string): boolean {
  try {
    return ["https:", "mailto:"].includes(new URL(url).protocol)
  } catch {
    return false
  }
}

/** The app's own page, on any of its tabs. Drive letters and escapes may be written differently. */
export function isSamePage(url: string, page: string): boolean {
  try {
    const [a, b] = [new URL(url), new URL(page)]
    if (a.protocol !== "file:") return a.origin !== "null" && a.origin === b.origin
    const file = (link: URL): string => link.host + decodeURIComponent(link.pathname).toLowerCase()
    return b.protocol === "file:" && file(a) === file(b)
  } catch {
    return false
  }
}
