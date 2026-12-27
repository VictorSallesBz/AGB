/** Messages written by the tweak scripts and the main process, which are in English. */
const PT: [pattern: RegExp, text: string][] = [
  [/This tweak requires a dedicated GPU/, "Este ajuste requer uma placa de vídeo dedicada"],
  [
    /This tweak was retired and can only be undone/,
    "Este ajuste foi aposentado e só pode ser desfeito",
  ],
  [/This tweak is only for NVIDIA GPUs/, "Este ajuste é só para placas NVIDIA"],
  [/This tweak is only for AMD Radeon GPUs/, "Este ajuste é só para placas AMD Radeon"],
  [
    /Windows did not keep the change \(it may need administrator rights\)/,
    "O Windows não manteve a alteração (pode ser necessário abrir como administrador)",
  ],
  [
    /Tamper Protection is on\. .*?try again\./,
    "A Proteção contra adulterações está ligada. Desative-a em Segurança do Windows > Proteção contra vírus e ameaças > Gerenciar configurações e tente de novo.",
  ],
  [
    /The app (\S+) could not be reinstalled\. You can get it from the Microsoft Store\./g,
    "O aplicativo $1 não pôde ser reinstalado. Você pode baixá-lo na Microsoft Store.",
  ],
  [/(\S+) could not be removed: /g, "$1 não pôde ser removido: "],
  [
    /Recall is blocked, but Windows did not remove its component \(code (-?\d+)\)\./,
    "O Recall está bloqueado, mas o Windows não removeu o componente (código $1).",
  ],
  [
    /Windows did not turn the Recall component back on \(code (-?\d+)\)\..*?off'\./,
    "O Windows não reativou o componente do Recall (código $1). Use 'Ativar ou desativar recursos do Windows'.",
  ],
  [
    /DISM could not (?:disable|enable) reserved storage \(code (-?\d+)\)\. .*?this\./,
    "O Windows não alterou o armazenamento reservado (código $1). Uma atualização pendente pode causar isso.",
  ],
  [
    /netsh could not (?:disable|restore) Teredo \(code (-?\d+)\)/,
    "O Windows não alterou o Teredo (código $1)",
  ],
  [/Discord was not found on this computer/, "O Discord não foi encontrado neste computador"],
  [/OneDrive is not installed on this computer/, "O OneDrive não está instalado neste computador"],
  [
    /The OneDrive uninstaller could not be read: /,
    "Não foi possível ler o desinstalador do OneDrive: ",
  ],
  [
    /(\d+) file\(s\) exist only in the OneDrive cloud\..*?try again\./,
    "$1 arquivo(s) existem só na nuvem do OneDrive. Clique com o botão direito na pasta do OneDrive, escolha 'Sempre manter neste dispositivo', espere o download e tente de novo.",
  ],
  [
    /Some files could not be moved out of (.+?) \(robocopy code (\d+)\)\. OneDrive was not removed\./,
    "Alguns arquivos não puderam ser movidos de $1 (código $2). O OneDrive não foi removido.",
  ],
  [
    /The OneDrive uninstaller returned code (-?\d+)/,
    "O desinstalador do OneDrive retornou o código $1",
  ],
  [
    /winget could not install OneDrive \(code (-?\d+)\)\. .*?onedrive\./,
    "O winget não conseguiu instalar o OneDrive (código $1). Você pode baixá-lo em microsoft.com/onedrive.",
  ],
  [
    /winget could not install PowerShell 7 \(code (-?\d+)\)\. .*?Store\./,
    "O winget não conseguiu instalar o PowerShell 7 (código $1). Você pode baixá-lo na Microsoft Store.",
  ],
  [
    /Windows Terminal was not found, or was never opened on this computer/,
    "O Terminal do Windows não foi encontrado ou nunca foi aberto neste computador",
  ],
  [
    /PowerShell 7 is not in the Windows Terminal list yet\. .*?try again\./,
    "O PowerShell 7 ainda não aparece no Terminal do Windows. Abra o Terminal uma vez e tente de novo.",
  ],
  [
    /No other profile was found in Windows Terminal/,
    "Nenhum outro perfil foi encontrado no Terminal do Windows",
  ],
  [
    /Windows did not allow creating a power plan/,
    "O Windows não permitiu criar um plano de energia",
  ],
  [
    /Windows did not accept the (?:AGB power|Ultimate Performance|previous power) plan/,
    "O Windows não aceitou o plano de energia",
  ],
  [
    /The NVIDIA driver did not keep the new settings/,
    "O driver da NVIDIA não manteve as novas configurações",
  ],
  [
    /Could not back up the NVIDIA settings: /,
    "Não foi possível salvar as configurações da NVIDIA: ",
  ],
  [
    /There is no backup of the NVIDIA settings .*?Control Panel\./,
    "Não há cópia das configurações da NVIDIA (aplicado por uma versão antiga do AGB). Use 'Restaurar' no Painel de Controle da NVIDIA.",
  ],
]

/** What Windows itself wrote is already in the user's language and is left as it is. */
export function translateTweakMessage(message: string | undefined, language: string): string {
  if (!message || language !== "pt") return message ?? ""
  return PT.reduce((text, [pattern, translated]) => text.replace(pattern, translated), message)
}
