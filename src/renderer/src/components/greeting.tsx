import { useState, useEffect } from "react"
import { invoke } from "@/lib/electron"
import useLanguageStore from "@/store/languageStore"

const GREETINGS = {
  pt: {
    general: ["Olá", "Boas-vindas", "Que bom ver você"],
    byTime: ["Bom dia", "Boa tarde", "Boa noite"],
  },
  en: {
    general: ["Welcome", "Hello", "Good to see you"],
    byTime: ["Good morning", "Good afternoon", "Good evening"],
  },
}

function Greeting() {
  const { language } = useLanguageStore()
  const [name, setName] = useState("")
  // Drawn once, so the greeting stays the same while the page is open.
  const [draw] = useState(() => {
    const hour = new Date().getHours()
    return {
      index: Math.floor(Math.random() * 4),
      period: hour < 12 ? 0 : hour < 18 ? 1 : 2,
    }
  })

  useEffect(() => {
    invoke({ channel: "get-user-name" })
      .then((username) => setName(username || ""))
      .catch((err) => console.error("Error fetching user name:", err))
  }, [])

  const { general, byTime } = GREETINGS[language] ?? GREETINGS.pt

  return (
    <h1 className="text-2xl font-bold mb-4">
      {general[draw.index] ?? byTime[draw.period]}
      {name && (
        <>
          ,{" "}
          <span className="bg-linear-to-r from-agb-primary to-agb-secondary bg-clip-text text-transparent">
            {name}
          </span>
        </>
      )}
    </h1>
  )
}

export default Greeting
