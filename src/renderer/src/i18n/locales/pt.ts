import { LocaleData } from "../types"

export const pt: LocaleData = {
  ui: {
    // Navegação
    navHome: "Painel",
    navTweaks: "Ajustes",
    navPerformance: "Desempenho",
    navDebloat: "Aplicativos",
    navUtilities: "Utilitários",
    navCleaner: "Limpeza",
    navRestore: "Restauração",
    navDns: "Gerenciador DNS",
    navSettings: "Configurações",

    // Ações e status comuns
    apply: "Aplicar",
    cancel: "Cancelar",
    delete: "Excluir",
    refresh: "Atualizar",
    flushDnsBtn: "Limpar Cache DNS (Flush)",
    flushDnsSuccess: "Cache DNS do Windows limpo com sucesso!",
    storageSenseTitle: "Sensor de Armazenamento Automático",
    storageSenseDesc:
      "Permite que o Windows 11 monitore o espaço e limpe arquivos temporários e lixeira em segundo plano.",
    storageSenseOpenSettings: "Configurações do Windows",
    storageSenseEnabledToast: "Sensor de Armazenamento ativado com sucesso!",
    storageSenseDisabledToast: "Sensor de Armazenamento desativado.",
    loading: "Carregando...",
    success: "Sucesso",
    error: "Erro",
    warning: "Aviso",
    runNow: "Executar Agora",
    cleaning: "Limpando...",
    uninstall: "Desinstalar",
    uninstalling: "Desinstalando...",
    enabled: "Ativado",
    disabled: "Desativado",
    recommended: "Recomendado",
    safe: "Seguro",
    risky: "Arriscado",
    caution: "Cuidado",
    active: "Ativo",
    inactive: "Inativo",
    size: "Tamanho",
    freed: "liberados",
    unknown: "Desconhecido",
    calculating: "Calculando...",
    version: "Versão",
    totalSizeLabel: "Tamanho total:",
    totalFreedLabel: "Total liberado:",
    lastCleanedLabel: "Última limpeza:",
    notCleanedYet: "Ainda não realizada.",
    selectAll: "Selecionar Todos",
    deselectAll: "Desmarcar Todos",
    cleanSelected: "Limpar Selecionados",

    // Painel / Dashboard
    cpuTitle: "CPU",
    cpuSubtitle: "Informações do Processador",
    model: "Modelo",
    cores: "Núcleos",
    threads: "Threads",
    usage: "Uso",
    temperature: "Temperatura",
    gpuTitle: "GPU",
    gpuSubtitle: "Informações Gráficas",
    vram: "VRAM",
    type: "Tipo",
    memoryTitle: "Memória",
    memorySubtitle: "Informações de RAM",
    totalMemory: "Memória Total",
    speed: "Velocidade",
    systemTitle: "Sistema",
    systemSubtitle: "Informações do Sistema",
    os: "Sistema Operacional",
    storageTitle: "Armazenamento",
    storageSubtitle: "Informações dos Discos",
    drive: "Unidade",
    activity: "Atividade",
    readSpeed: "Leitura",
    writeSpeed: "Escrita",
    tweaksTitle: "Ajustes",
    tweaksSubtitle: "Ajustes Aplicados",
    availableTweaks: "Ajustes Disponíveis",
    activeTweaks: "Ajustes Ativos",
    loadingSystemData: "Carregando dados do sistema...",

    // Modo Jogo / Game Booster
    gameModeTitle: "Game Booster",
    gameModeDesc:
      "Durante a partida, usa o melhor plano de energia disponível e pausa a Pesquisa do Windows, os downloads de atualizações e as notificações.",
    gameModeActive: "Ativado",
    gameModeInactive: "Desativado",
    gameModeActivate: "Ativar Modo Jogo",
    gameModeDeactivate: "Desativar Modo Jogo",
    gameModeTelemetryPaused:
      "Pesquisa do Windows, downloads de atualizações, notificações e as medições deste painel estão pausados. Desative quando terminar de jogar para tudo voltar ao normal.",
    gameModeActivatedToast: "Modo Jogo ativado.",
    gameModeDeactivatedToast: "Modo Jogo desativado. Suas configurações anteriores voltaram.",

    // Ajustes / Tweaks
    searchTweaksPlaceholder: "Pesquisar ajustes...",
    catAll: "Todos",
    catGeneral: "Geral",
    catAppearance: "Aparência",
    catPerformance: "Desempenho",
    catPrivacy: "Privacidade",
    catGaming: "Jogos",
    catNetwork: "Rede",
    catGPU: "GPU",
    catSystem: "Sistema",
    reapplyTip: "Dica: Segure 'Alt' para forçar a reaplicação dos ajustes.",
    badgeDocs: "Manual",
    badgeApply: "Aplicar",
    badgeReapply: "Reaplicar",

    // Limpeza / Clean
    systemCleanerTitle: "Limpeza do Sistema",
    calculatingTotalSize: "Calculando tamanho total...",
    cleaningProgress: "Limpando...",

    // Utilitários / Utilities
    searchUtilitiesPlaceholder: "Pesquisar utilitários...",

    // Pontos de Restauração / Restore Points
    searchRestorePointsPlaceholder: "Pesquisar Pontos de Restauração...",
    createRestorePoint: "Criar Ponto de Restauração Rápido",
    createCustomRestorePoint: "Ponto Personalizado",
    deleteAllRestorePoints: "Excluir Todos",
    quickRestorePoint: "Ponto Rápido",
    noRestorePointsFound: "Nenhum Ponto de Restauração Encontrado",
    noRestorePointsMatch: "Nenhum ponto de restauração corresponde à sua pesquisa.",
    restorePointNotice:
      "Crie um ponto de restauração para preservar o estado do seu sistema e restaurá-lo quando necessário.",
    colName: "Nome / Descrição",
    colActions: "Ações",
    btnRestore: "Restaurar",
    tabRestorePoints: "Pontos de Restauração",
    tabRevertTweaks: "Reverter Ajustes Aplicados",
    undoAllTweaks: "Desfazer Todos os Ajustes",
    undo: "Desfazer",
    tweak: "Ajuste",
    notReversible: "Não reversível",
    whyNotReversible: "Por que alguns ajustes não são reversíveis?",
    undoWarningFootnote:
      "Alguns ajustes baixam aplicativos de novo ao serem desfeitos, então pode levar alguns minutos e exigir internet.",
    systemRestoreNotice:
      "A listagem e criação de pontos de restauração funciona diretamente via Restauração do Sistema do Windows.",
    restoreSystemTitle: "Restaurar Sistema",
    restoreSystemConfirm: "Tem certeza de que deseja restaurar seu sistema para",
    restoreSystemWarning:
      "Seu computador será reiniciado em breve e o ponto de restauração será aplicado. Seus arquivos pessoais não serão afetados, mas aplicativos instalados recentemente poderão ser removidos.",
    createCustomRestorePointTitle: "Criar Ponto de Restauração Personalizado",
    enterRestorePointName: "Digite o nome do ponto de restauração",
    deleteAllRestorePointsTitle: "Excluir Todos os Pontos de Restauração",
    deleteAllRestorePointsConfirm:
      "Tem certeza de que deseja excluir todos os pontos de restauração? Esta ação não pode ser desfeita e removerá todos os pontos de restauração do computador.",
    noAppliedTweaks: "Nenhum Ajuste Aplicado",
    noAppliedTweaksDesc:
      "Você não possui nenhum ajuste aplicado. Acesse a página de Ajustes para aplicar.",
    confirmUndoAllTitle: "Desfazer Todos os Ajustes",

    // Gerenciador DNS / DNS Manager
    testLatency: "Testar Latência",
    customDNS: "DNS Personalizado",
    primaryDNS: "DNS Primário",
    secondaryDNS: "DNS Secundário (Opcional)",
    applyCustomDNS: "Aplicar DNS Personalizado",
    timeout: "Tempo Esgotado",
    confirmDNSChange: "Confirmar Alteração de DNS",
    confirmDNSChangeText: "Você está prestes a alterar seus servidores DNS para",
    dnsFlushWarning:
      "A mudança vale para as placas de rede conectadas à internet e o cache DNS será limpo. Para voltar ao DNS do provedor, escolha Automático.",
    enterValidIpv4: "Insira endereços IPv4 válidos para os servidores DNS personalizados.",
    testCustomDnsPing: "Testar Ping do DNS",
    testPingIpTitle: "Testar Ping de IP / Domínio",
    testPingIpPlaceholder: "Digite um IP ou domínio (ex: 8.8.8.8, 1.1.1.1, google.com)...",
    testPingBtn: "Testar Ping",
    testPingTesting: "Testando...",
    testPingQuickPresets: "Testes Rápidos:",
    pingStatusExcellent: "Excelente",
    pingStatusGood: "Bom",
    pingStatusModerate: "Moderado",
    pingStatusHigh: "Alto",
    pingStatusTimeout: "Tempo Esgotado / Inacessível",
    customDnsPingResults: "Latência do DNS Personalizado:",

    // Aplicativos / Debloat
    subTabInstalledApps: "Aplicativos Instalados",
    subTabStartupApps: "Inicialização do Windows",
    searchAppsPlaceholder: "Pesquisar aplicativos instalados...",
    searchStartupPlaceholder: "Pesquisar programas de inicialização...",
    uninstallSelected: "Desinstalar Selecionados",
    confirmUninstall: "Confirmar Desinstalação",
    loadingInstalledApps: "Carregando aplicativos instalados...",
    loadingStartupApps: "Carregando programas de inicialização...",
    noInstalledAppsFound: "Nenhum aplicativo instalado encontrado.",
    noStartupAppsFound: "Nenhum programa de inicialização encontrado.",
    colAppName: "Nome",
    colAppPublisher: "Editor / Fornecedor",
    colAppVersion: "Versão",
    colAppDate: "Data de Instalação",
    colAppSize: "Tamanho",
    colStartupName: "Programa",
    colStartupLocation: "Origem",
    colStartupCommand: "Comando / Executável",
    colStartupStatus: "Status",
    startupToggleSuccess: "Status de inicialização alterado com sucesso.",
    startupToggleError: "Falha ao alterar status de inicialização.",

    // Configurações / Settings
    appearance: "Aparência",
    theme: "Tema",
    themeSystem: "Sistema",
    themeDark: "Escuro",
    themeLight: "Claro",
    updates: "Atualizações",
    checkForUpdates: "Verificar Atualizações",
    dataManagement: "Gerenciamento de Dados",
    legacyBackups: "Backups Legados",
    legacyBackupsDesc:
      "Remove a pasta C:\\AGB, usada por versões antigas para guardar cópias do registro",
    deleteBackups: "Excluir Backups",
    deleteLegacyBackupsTitle: "Excluir Backups Antigos",
    deleteLegacyBackupsConfirm:
      "A pasta C:\\AGB e tudo que estiver dentro dela serão excluídos permanentemente. Deseja continuar?",
    clearCache: "Limpar Cache do AGB",
    clearCacheDesc: "Remove arquivos temporários e logs que o AGB possa deixar para trás.",
    clearCacheBtn: "Limpar Cache",
    language: "Idioma do Aplicativo",
    languageDesc: "Selecione o idioma de exibição do aplicativo",
    loadingSystemDataDesc: "Isso pode levar alguns instantes dependendo do seu sistema",
  },

  tweaks: {
    "24-hour-clock": {
      title: "Relógio em Formato 24 Horas",
      description:
        "Altera o formato de exibição do relógio do Windows para 24 horas (ex: 14:00 em vez de 2:00 PM).",
    },
    "align-taskbar-left": {
      title: "Alinhar Barra de Tarefas à Esquerda",
      description:
        "Alinha os ícones e o botão iniciar da barra de tarefas para o lado esquerdo da tela como no Windows 10.",
    },
    "debloat-windows": {
      title: "Despoluir o Windows (Debloat)",
      description:
        "Abre a lista de aplicativos integrados e bloatwares do Windows para você escolher quais deseja desinstalar.",
    },
    "detailed-bsod": {
      title: "Tela Azul Detalhada (BSOD)",
      description:
        "Adiciona informações técnicas completas e código legível à Tela Azul da Morte (BSOD).",
    },
    "disable-background-ms-store-apps": {
      title: "Desativar Apps da MS Store em Segundo Plano",
      description:
        "Impede que aplicativos da Microsoft Store fiquem rodando em segundo plano consumindo CPU e RAM.",
    },
    "consumer-features": {
      title: "Desativar Sugestões e Apps Promocionais",
      description:
        "Impede que o Windows instale sozinho jogos, aplicativos patrocinados e atalhos da Microsoft Store.",
      warning: "Alguns aplicativos padrão podem ficar inacessíveis.",
      modal:
        "Desativar sugestões e recursos promocionais pode tornar alguns aplicativos padrão (ex: Vincular ao Celular) inacessíveis. Deseja continuar?",
    },
    "disable-copilot": {
      title: "Desativar Microsoft Copilot",
      description:
        "Remove o aplicativo Microsoft Copilot e bloqueia o assistente por política do Windows.",
    },
    "disable-core-isolation": {
      title: "Desativar Isolamento de Núcleo (HVCI)",
      description:
        "Desativa a Integridade de Memória (HVCI). Pode render alguns quadros a mais em jogos limitados pelo processador, em troca de menos proteção contra drivers maliciosos.",
      warning:
        "Reduz a segurança do Windows. Não use se você joga na FACEIT, na GamersClub ou Valorant (Vanguard), que podem exigir a HVCI ativa.",
      modal:
        "A Integridade de Memória impede que drivers maliciosos rodem com acesso total ao sistema. Desativar pode render alguns quadros a mais em jogos limitados pelo processador, mas **deixa o PC menos protegido**.\n\n**Não use** se você joga **CS2 na FACEIT / GamersClub** ou **Valorant (Vanguard)**: essas plataformas podem exigir a HVCI ativa.",
    },
    "disable-defender-rtp": {
      title: "Desativar Proteção em Tempo Real do Defender",
      description:
        "Desativa a verificação contínua em segundo plano do Microsoft Defender para liberar uso de disco e CPU.",
      warning:
        "Quando usar: apenas temporariamente em PCs fracos ou com outro antivírus. Quando NÃO usar: uso diário sem proteção alternativa.",
      modal:
        "**Quando usar:** Apenas temporariamente em máquinas com pouca RAM/CPU ou se já utilizar outro antivírus.\n\n**Quando NÃO usar:** No uso diário sem outro antivírus instalado.\n\nPara aplicar no Windows 10/11, desative primeiro a **Proteção contra Violações** em **Segurança do Windows -> Proteção contra vírus e ameaças -> Gerenciar configurações**.",
    },
    "disable-edge-pre-launching": {
      title: "Desativar Pré-carregamento do Microsoft Edge",
      description:
        "Impede que o Edge inicie automaticamente processos em segundo plano ao ligar o Windows.",
    },
    "disable-gamebar": {
      title: "Desativar Xbox Game Bar",
      description: "Remove a Xbox Game Bar e desliga a gravação de jogos em segundo plano.",
      warning:
        "Não use em Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D): o Windows usa a Game Bar para colocar o jogo nos núcleos certos.",
      modal:
        "Remove a Game Bar (Win + G) e a gravação em segundo plano. Se você usa outro programa para gravar, não fará falta.\n\n**Não use** em processadores Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D): neles o Windows usa a Game Bar para reconhecer o jogo e colocá-lo nos núcleos com cache 3D. Os X3D de um chip só, como 5800X3D, 7800X3D e 9800X3D, não dependem disso.",
    },
    "disable-hibernation": {
      title: "Desativar Hibernação do Sistema",
      description:
        "Desativa a hibernação e exclui o arquivo hiberfil.sys, liberando vários gigabytes de espaço no disco C:.",
      warning:
        "Quando usar: PCs de mesa (Desktops) para liberar GB do SSD. Quando NÃO usar: notebooks que dependem da hibernação ao fechar a tampa.",
    },
    "disable-location-tracking": {
      title: "Desativar Rastreamento de Localização",
      description:
        "Bloqueia o acesso a dados de localização geográfica pelo Windows e aplicativos em segundo plano.",
    },
    "disable-lockscreen-blur": {
      title: "Desativar Desfoque da Tela de Bloqueio",
      description: "Mostra a imagem de fundo nítida na tela de entrada, sem o efeito de desfoque.",
    },
    "disable-lockscreen-tips": {
      title: "Desativar Dicas na Tela de Bloqueio",
      description:
        "Desativa fatos engraçados, dicas, truques e sugestões na tela de bloqueio do Windows.",
    },
    "disable-mouse-acceleration": {
      title: "Desativar Aceleração do Mouse (Entrada 1:1)",
      description:
        "Remove a aceleração não linear do cursor para proporcionar precisão absoluta de mira nos jogos.",
      modal:
        "Este ajuste substitui a curva de aceleração de ponteiro padrão do Windows por uma curva linear 1:1, proporcionando precisão absoluta em jogos.",
    },
    "disable-rdp-warnings": {
      title: "Desativar Avisos de Segurança RDP",
      description:
        "Oculta os avisos de segurança ao abrir arquivos de Área de Trabalho Remota (.rdp) não assinados.",
      warning:
        "Arquivos RDP podem ser usados em ataques; recomenda-se manter esta proteção ativada.",
      modal:
        "Desativa os avisos de segurança da Microsoft para arquivos de Área de Trabalho Remota (.rdp). Arquivos RDP não assinados conectarão diretamente sem alerta de confirmação.",
    },
    "disable-windows-recall": {
      title: "Desativar Windows Recall",
      description:
        "Desativa a captura contínua de screenshots e análise de IA do recurso Recall no Windows 11.",
    },
    "disable-taskbar-search": {
      title: "Ocultar Pesquisa da Barra de Tarefas",
      description:
        "Oculta a caixa ou ícone de pesquisa da barra de tarefas para liberar espaço e recursos visuais.",
    },
    "disable-telemetry": {
      title: "Desativar Telemetria e Coleta de Dados",
      description:
        "Desliga o envio de dados de diagnóstico, o serviço DiagTrack, os relatórios de erro do Windows e o envio automático de amostras do Defender.",
    },
    "disable-wifi-sense": {
      title: "Desativar Sensor de Wi-Fi (Wi-Fi Sense)",
      description:
        "Bloqueia o Wi-Fi Sense, que conectava a redes abertas sozinho. A Microsoft já retirou esse recurso do Windows 10 1803 em diante; só faz diferença em versões mais antigas.",
    },
    "disable-xbox-services": {
      title: "Desativar Serviços Xbox",
      description:
        "Desativa os serviços em segundo plano do ecossistema Xbox sem desinstalar os aplicativos.",
      warning:
        "Quando usar: jogadores só de Steam/Riot/Epic. Quando NÃO usar: quem usa PC Game Pass, Xbox App ou adaptador sem fio Xbox.",
      modal:
        "**Quando usar:** Recomendado para quem joga apenas na Steam, Epic ou Riot e quer economizar RAM desativando serviços Xbox em segundo plano.\n\n**Quando NÃO usar:** Não aplique se você utiliza **PC Game Pass**, **Xbox App** ou jogos multiplayer da Microsoft Store.",
    },
    "enable-dark-mode": {
      title: "Ativar Modo Escuro no Sistema",
      description: "Aplica o tema escuro nativo em todo o Windows e nos aplicativos compatíveis.",
    },
    "enable-end-task-right-click": {
      title: "Ativar 'Finalizar Tarefa' no Botão Direito",
      description:
        "Adiciona a opção rápida de finalizar processos travados diretamente pelo menu de contexto da barra de tarefas.",
    },
    "enable-game-mode": {
      title: "Ativar Modo de Jogo do Windows",
      description:
        "Liga o Modo de Jogo do Windows, que dá prioridade ao jogo e segura atualizações durante a partida.",
    },
    "enable-hags": {
      title: "Ativar Agendamento de GPU por Hardware (HAGS)",
      description:
        "Passa parte do agendamento da memória de vídeo para a própria GPU. É necessário para o DLSS Frame Generation; o ganho em outros jogos varia.",
      warning:
        "Quando usar: GPUs RTX/RX modernas (necessário para DLSS Frame Gen). Quando NÃO usar: se notar engasgos no OBS ou em GPUs antigas (GTX/RX 500).",
    },
    "enable-legacy-photo-viewer": {
      title: "Restaurar Visualizador de Fotos Clássico",
      description:
        "Restaura o clássico e ultrarrápido Visualizador de Fotos do Windows 7 para abrir imagens instantaneamente.",
    },
    "enable-optimization-for-windowed-games": {
      title: "Otimização para Jogos em Modo Janela",
      description:
        "Aplica o modelo moderno de apresentação DirectX para reduzir latência e habilitar Auto HDR em jogos em modo janela.",
    },
    "hide-taskview-and-widgets": {
      title: "Ocultar Visão de Tarefas e Widgets",
      description:
        "Tira da barra de tarefas os botões de Widgets e Visão de Tarefas e desinstala o pacote de Widgets.",
      modal:
        "O recurso de Widgets do Windows será desinstalado. Ao desfazer o ajuste, o AGB o reinstala pela Microsoft Store.\n\nPara reinstalar por conta própria, procure por 'Windows Web Experience Pack' na Microsoft Store.",
    },
    "menu-show-delay-zero": {
      title: "Eliminar Atraso de Menus (MenuShowDelay 0)",
      description:
        "Reduz o atraso de abertura de menus de contexto do Windows para 0ms, tornando o sistema instantâneo.",
    },
    "optimize-amd-settings": {
      title: "Otimizar Configurações AMD Radeon",
      description:
        "Desativa o ULPS, liga o cache de shaders do driver, reduz a fila de quadros e aumenta o tempo limite de resposta da GPU em placas AMD Radeon.",
      modal:
        "Altera no registro as configurações do driver AMD Radeon:\n- desativa o ULPS, estado de baixo consumo que pode causar travadinhas;\n- liga o cache de shaders do driver;\n- reduz a fila de quadros para 1;\n- aumenta para 8 segundos o tempo que o Windows espera antes de reiniciar o driver.",
      warning:
        "A fila de quadros menor reduz a latência, mas pode baixar o FPS quando o processador é o limite.",
    },
    "optimize-discord": {
      title: "Otimizar Desempenho do Discord",
      description:
        "Fecha o Discord, desliga a aceleração de hardware e a abertura junto com o Windows, e limpa caches e logs.",
      modal:
        "O Discord será **fechado** e, em seguida, o AGB:\n- desliga a aceleração de hardware, para o Discord não disputar a placa de vídeo com o jogo (o Discord passa a usar um pouco mais de processador);\n- desliga a abertura junto com o Windows;\n- liga a opção de minimizar para a bandeja;\n- limpa caches, relatórios de erro e logs.\n\nO overlay do jogo não é alterado: desligue-o nas configurações do Discord, se quiser. Desfazer o ajuste traz de volta suas configurações.",
    },
    "optimize-input-lag": {
      title: "Desligar Atalhos que Interrompem o Jogo",
      description:
        "Desliga os atalhos de acessibilidade que interrompem o jogo, como o aviso que aparece ao apertar Shift 5 vezes.",
    },
    "optimize-network-settings": {
      title: "Otimizar Configurações de Rede (TCP/IP)",
      description:
        "Desliga o algoritmo de Nagle, a economia de energia da placa de rede e o limite de rede durante a reprodução de mídia, e ajusta opções do TCP. Ajuda mais em jogos que usam TCP.",
    },
    "optimize-ntfs": {
      title: "Otimizar Sistema de Arquivos NTFS",
      description:
        "Desativa a criação de nomes curtos 8.3 e carimbos de último acesso no NTFS para acelerar o acesso ao disco.",
      warning:
        "Ideal para SSDs e NVMe: elimina gravações de último acesso e criação de nomes curtos 8.3.",
    },
    "optimize-nvidia-settings": {
      title: "Otimizar Configurações NVIDIA",
      description:
        "Aplica no driver NVIDIA um perfil global voltado a desempenho: energia no máximo, baixa latência, cache de shaders ilimitado e V-Sync desligado.",
      modal:
        "O AGB troca as configurações globais do driver NVIDIA por um perfil voltado a desempenho.\n\nAntes disso, ele guarda uma cópia das suas configurações atuais, e **Desfazer** traz essas configurações de volta. Perfis que você criou para jogos específicos não são alterados.",
      warning:
        "Desliga o V-Sync em todos os jogos. Se você usa G-SYNC junto com V-Sync, a imagem pode aparecer cortada: religue o V-Sync no painel da NVIDIA.",
    },
    "optimize-visual-effects": {
      title: "Otimizar Efeitos Visuais do Windows",
      description:
        "Desliga animações e sombras do Windows, mantendo as fontes suavizadas e o conteúdo das janelas ao arrastar.",
    },
    "remove-gaming-apps": {
      title: "Remover Aplicativos Xbox Integrados",
      description:
        "Remove os aplicativos da Xbox Live e pacotes de jogos secundários pré-instalados pelo Windows.",
      warning:
        "Não use se você joga no PC Game Pass ou pelo Xbox App, nem em Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D).",
      modal:
        "**Não use** se você joga no **PC Game Pass** ou pelo **Xbox App**, nem em processadores Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D), que dependem da Game Bar para colocar o jogo nos núcleos certos.\n\nEste ajuste não tem botão de desfazer. Para reinstalar, procure por 'Xbox' e 'Xbox Game Bar' na Microsoft Store.",
    },
    "remove-ms-bing-integration": {
      title: "Remover Integração com Bing e Busca Web",
      description:
        "Remove resultados do Bing na barra de pesquisa do Windows e desativa a busca na web no menu Iniciar.",
      modal:
        "Remove os aplicativos do Bing (Notícias, Clima, Finanças e outros) e desliga os resultados da web na busca do Windows.\n\nAo desfazer, a busca na web volta e o AGB reinstala Notícias e Clima. Os demais podem ser reinstalados pela Microsoft Store.",
    },
    "remove-onedrive": {
      title: "Remover Microsoft OneDrive",
      description:
        "Desinstala completamente o cliente Microsoft OneDrive e impede sua inicialização com o sistema.",
      warning:
        "Quando usar: se não usa nuvem Microsoft. Quando NÃO usar: se Área de Trabalho/Documentos dependem de backup automático no OneDrive.",
      modal:
        "**Quando usar:** Se você não usa sincronização do OneDrive e quer parar seus processos de inicialização.\n\n**Quando NÃO usar:** Se suas pastas Área de Trabalho ou Documentos estão sincronizadas exclusivamente no OneDrive.\n\nOs arquivos locais serão movidos para sua pasta de usuário. É possível reinstalar pelo site oficial da Microsoft.",
    },
    "revert-context-menu": {
      title: "Restaurar Menu de Contexto Clássico do Windows 10",
      description:
        "Restaura o menu de clique com botão direito clássico e completo no Windows 11, sem o botão 'Mostrar mais opções'.",
    },
    "set-powershell7-default": {
      title: "Definir PowerShell 7 como Padrão",
      description:
        "Define o PowerShell 7 moderno como perfil padrão no Windows Terminal (instala o PS7 se ausente).",
      modal:
        "Este ajuste alterará o perfil padrão do Windows Terminal para o PowerShell 7. Caso o PowerShell 7 ainda não esteja instalado no sistema, ele será baixado e instalado automaticamente.",
    },
    "set-services-to-manual": {
      title: "Configurar Serviços Desnecessários para Manual",
      description:
        "Muda dezenas de serviços do Windows para início manual, para que só rodem quando forem necessários. O ganho em PCs atuais costuma ser pequeno.",
    },
    "set-win32-priority-separation": {
      title: "Prioridade de CPU para Aplicativos em Foco",
      description:
        "Garante que o programa em primeiro plano receba mais tempo do processador. Já é o comportamento padrão do Windows; só muda algo se outro otimizador tiver alterado esse valor.",
    },
    "show-seconds-in-taskbar-clock": {
      title: "Mostrar Segundos no Relógio da Barra de Tarefas",
      description:
        "Exibe a contagem de segundos ao lado da hora no relógio da barra de tarefas do Windows.",
    },
    "agb-power-plan": {
      title: "Plano de Energia Gamer AGB",
      description:
        "Cria um plano de energia próprio com todos os núcleos disponíveis, turbo liberado e economia do PCI Express desligada. Na tomada, a tela e o PC não entram em suspensão.",
      warning:
        "Não use em Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D): impede o estacionamento de núcleos e pode baixar o FPS. Notebooks podem esquentar mais.",
    },
    "ultimate-performance-plan": {
      title: "Plano de Energia Desempenho Máximo",
      description:
        "Cria e ativa uma cópia do plano Desempenho Máximo do Windows. Na tomada, a tela e o PC não entram em suspensão, e o consumo parado aumenta.",
      warning:
        "Não use em Ryzen X3D de dois chips (7900X3D, 7950X3D, 9900X3D, 9950X3D): impede o estacionamento de núcleos e pode baixar o FPS. Notebooks podem esquentar mais.",
    },
    wpbt: {
      title: "Desativar WPBT (Bloatware da Placa-Mãe)",
      description:
        "Impede que softwares integrados na BIOS/UEFI de fabricantes sejam instalados automaticamente na inicialização.",
      warning: "Alguns softwares do fabricante podem não iniciar no boot.",
      modal:
        "A desativação do WPBT (Windows Platform Binary Table) impede que os fabricantes da sua placa-mãe instalem softwares e utilitários automaticamente na inicialização do Windows. Deseja confirmar?",
    },
    "disable-mpo": {
      title: "Desativar Multiplane Overlay (MPO)",
      description:
        "Desativa o MPO do Windows. Só vale a pena se você tem piscadas, telas pretas ou travadinhas com placas NVIDIA ou AMD.",
      warning:
        "Só use se a tela pisca ou fica preta. Sem o MPO, jogos em janela ou tela cheia sem bordas podem perder o G-SYNC/FreeSync e ganhar latência.",
    },
    "disable-usb-selective-suspend": {
      title: "Desativar Suspensão Seletiva de USB",
      description:
        "Impede que o Windows suspenda portas USB para economizar energia, evitando atraso ao despertar mouses, teclados e dongles sem fio.",
    },
    "disable-delivery-optimization": {
      title: "Desativar Delivery Optimization (Updates P2P)",
      description:
        "Impede que o Windows use sua banda de upload para enviar atualizações a outros computadores na internet, reduzindo picos de ping.",
    },
    "disable-fast-startup": {
      title: "Desativar Inicialização Rápida (Fast Startup)",
      description:
        "Garante reinicialização limpa dos drivers, GPU e placa de rede ao desligar o PC, evitando perda de desempenho acumulada.",
    },
    "disable-reserved-storage": {
      title: "Desativar Armazenamento Reservado",
      description:
        "Libera os 7 a 10 GB de espaço em disco que o Windows reserva permanentemente para atualizações e arquivos temporários.",
      warning: "Recomendado para SSDs onde você deseja liberar 7 a 10 GB reservados pelo Windows.",
    },
    "disable-sysmain": {
      title: "Desativar SysMain (Superfetch)",
      description:
        "Para e desativa o serviço SysMain, que pré-carrega programas na memória. Reduz leituras em segundo plano no disco.",
      warning:
        "Quando usar: Windows instalado em SSD ou NVMe. Quando NÃO usar: sistema instalado em HD mecânico (HDD).",
      modal:
        "**Quando usar:** Somente se o Windows estiver em um **SSD ou NVMe** (evita leituras em segundo plano e economiza RAM).\n\n**Quando NÃO usar:** Se o Windows estiver em um **HD mecânico (HDD)**, onde o SysMain ajuda no carregamento de programas.",
    },
    "disable-memory-compression": {
      title: "Desativar Compressão de Memória RAM",
      description:
        "Impede que a CPU gaste ciclos comprimindo páginas ociosas de RAM em segundo plano durante jogos.",
      warning:
        "Quando usar: PCs com 16 GB ou mais de RAM. Quando NÃO usar: PCs com 8 GB de RAM ou menos.",
      modal:
        "**Quando usar:** Apenas em PCs com **16 GB de RAM ou mais**, evitando uso de CPU comprimindo RAM durante jogos como CS2.\n\n**Quando NÃO usar:** Em sistemas com **8 GB de RAM ou menos**, onde a compressão evita falta de memória. Requer reinicialização.",
    },
    "keyboard-repeat-rate": {
      title: "Maximizar Taxa de Repetição do Teclado",
      description:
        "Reduz ao mínimo o atraso inicial e maximiza a velocidade de repetição de teclas no Windows.",
    },
    "prefer-ipv4-over-ipv6": {
      title: "Preferir IPv4 em vez de IPv6",
      description:
        "Faz o Windows priorizar conexões IPv4 sem desativar o IPv6, evitando lentidão de handshake e sem quebrar recursos modernos.",
      warning:
        "Prioriza conexões IPv4 sem desativar o IPv6, evitando quebra de serviços do Windows.",
    },
    "disable-teredo": {
      title: "Desativar Túnel IPv6 Teredo",
      description:
        "Desliga o tunelamento legado Teredo que pode adicionar latência de rede em alguns roteadores.",
      warning:
        "Quando usar: jogos dedicados (CS2, Valorant, Steam). Quando NÃO usar: se usar chat Xbox Party ou multiplayer da Microsoft Store.",
    },
    "enable-long-paths": {
      title: "Ativar Caminhos Longos (>260 Caracteres)",
      description:
        "Remove o limite clássico de 260 caracteres em caminhos de pastas e arquivos no Windows.",
    },
    "show-hidden-files": {
      title: "Mostrar Arquivos e Pastas Ocultos",
      description: "Exibe arquivos e pastas ocultos diretamente no Explorador de Arquivos.",
    },
    "show-file-extensions": {
      title: "Mostrar Extensões de Arquivo",
      description:
        "Exibe as extensões reais (.exe, .bat, .jpg, etc.) no Explorador de Arquivos para maior praticidade e segurança.",
    },
    "revert-start-menu-layout": {
      title: "Reverter Layout do Menu Iniciar e Ocultar Recomendações",
      description:
        "Oculta a seção de arquivos/apps recomendados e simplifica o layout do Menu Iniciar do Windows 11.",
    },
    "disable-store-search-suggestions": {
      title: "Desativar Sugestões da Store na Busca",
      description:
        "Impede que a barra de busca e o Menu Iniciar sugiram aplicativos da Microsoft Store.",
    },
    "remove-explorer-home-and-gallery": {
      title: "Abrir Explorer em 'Este Computador' e Ocultar Galeria",
      description:
        "Configura o Explorador de Arquivos para abrir direto em 'Este Computador' e oculta a seção Galeria da barra lateral.",
    },
    "enable-numlock-on-startup": {
      title: "Ativar Num Lock ao Iniciar",
      description:
        "Ativa automaticamente a tecla Num Lock ao ligar o computador e na tela de login.",
    },
    "disable-lockscreen": {
      title: "Desativar Tela de Bloqueio",
      description:
        "Pula a imagem de capa da tela de bloqueio e vai direto para o campo de senha ou PIN.",
    },
  },

  utilities: {
    "Disk Cleaner": {
      name: "Limpeza de Disco",
      description: "Libera espaço em disco removendo arquivos temporários e desnecessários.",
      buttonText: "Limpar",
    },
    "Storage Sense": {
      name: "Sensor de Armazenamento",
      description: "Libera espaço automaticamente eliminando arquivos de que você não precisa.",
    },
    "System Information": {
      name: "Informações do Sistema",
      description: "Exibe informações técnicas detalhadas sobre o seu sistema e hardware.",
      buttonText: "Ver Detalhes",
    },
    "Graphics Driver": {
      name: "Driver de Vídeo",
      description:
        "Reinicia o driver de vídeo para corrigir falhas na imagem. A tela apaga por alguns segundos; feche os jogos antes.",
      buttonText: "Reiniciar",
    },
    "Restart Windows Explorer": {
      name: "Reiniciar Windows Explorer",
      description:
        "Reinicia o Windows Explorer e a barra de tarefas para corrigir travamentos ou congelamentos.",
      buttonText: "Reiniciar",
    },
    "Windows Search and UI": {
      name: "Pesquisa e Interface do Windows",
      description:
        "Reinicia a Pesquisa do Windows e o Menu Iniciar quando eles param de responder.",
      buttonText: "Reiniciar",
    },
    "Flush DNS Cache": {
      name: "Limpar Cache DNS",
      description: "Resolve problemas de conexão limpando o cache do resolvedor DNS do Windows.",
      buttonText: "Limpar",
    },
    "Renew IP Connection": {
      name: "Renovar Conexão IP",
      description:
        "Pede um novo endereço IP ao roteador para resolver quedas e conflitos. A internet cai por alguns segundos.",
      buttonText: "Renovar Conexão",
    },
    "Fix Bluetooth": {
      name: "Corrigir Bluetooth",
      description:
        "Reinicia o serviço de Bluetooth. Os dispositivos conectados caem por alguns segundos.",
      buttonText: "Corrigir",
    },
    "System File Checker": {
      name: "Verificador de Arquivos do Sistema (SFC)",
      description: "Verifica os arquivos do Windows e repara os que estiverem corrompidos.",
      buttonText: "Reparar",
    },
    "DISM Health Restore": {
      name: "Restauração de Imagem DISM",
      description: "Usa o DISM para reparar a imagem do Windows e corrigir problemas do sistema.",
      buttonText: "Reparar",
    },
    "Check Disk": {
      name: "Verificar Disco (CHKDSK)",
      description:
        "Verifica o sistema de arquivos do disco do Windows sem precisar reiniciar. Não corrige os erros que exigem o disco desmontado.",
      buttonText: "Verificar",
    },
    "Restart Audio Service": {
      name: "Reiniciar Serviço de Áudio",
      description: "Corrige problemas de som reiniciando o serviço de áudio do Windows.",
      buttonText: "Reiniciar",
    },
    "Network Reset": {
      name: "Redefinir Rede (Stack TCP/IP)",
      description:
        "Restaura o Winsock e a pilha TCP/IP para o padrão. Exige reiniciar o PC e apaga endereços IP fixos.",
      buttonText: "Redefinir",
    },
    "Volume Mixer": {
      name: "Mixer de Volume",
      description: "Abre o mixer clássico de volume do Windows para controle individual de canais.",
      buttonText: "Abrir Mixer",
    },
    "Windows Update": {
      name: "Windows Update",
      description:
        "Abre o Windows Update e mostra atalhos para drivers opcionais e dos fabricantes.",
      buttonText: "Verificar / Abrir",
    },
    "DPC Latency & Driver Diagnostics": {
      name: "Precisão do Temporizador e Drivers",
      description:
        "Mede a precisão do temporizador do Windows e lista dispositivos com erro. Não mede a latência DPC de cada driver; para isso, use o LatencyMon.",
      buttonText: "Verificar",
    },
    "Anti-Cheat Readiness Checker": {
      name: "Verificador Anti-Cheat (FACEIT / GamersClub / Vanguard)",
      description:
        "Mostra se TPM 2.0, Secure Boot, VBS e Integridade de Memória (HVCI), exigidos por alguns anti-cheats, estão ativos.",
      buttonText: "Verificar",
    },
    "Per-Game Exe Optimizer": {
      name: "Otimizar Jogo Específico (.exe)",
      description:
        "Escolha o .exe de um jogo para usar a GPU de alto desempenho, desligar as Otimizações de Tela Cheia e ignorar a escala de DPI só nele.",
      buttonText: "Selecionar .exe",
    },
    "Restore Per-Game Exe Optimizations": {
      name: "Reverter Otimizações de Jogos (.exe)",
      description: "Devolve aos jogos otimizados pelo AGB as configurações que eles tinham antes.",
      buttonText: "Reverter Jogos",
    },
  },

  cleanups: {
    temp: {
      label: "Limpar Arquivos Temporários",
      description:
        "Remove arquivos temporários do Windows e do usuário criados há mais de 24 horas.",
    },
    prefetch: {
      label: "Limpar Arquivos Prefetch",
      description:
        "Apaga os dados de pré-carregamento. O Windows os recria; os programas podem abrir mais devagar na primeira vez.",
    },
    recyclebin: {
      label: "Esvaziar Lixeira",
      description: "Remove permanentemente todos os arquivos contidos na Lixeira.",
    },
    "windows-update": {
      label: "Limpar Cache do Windows Update",
      description:
        "Remove os arquivos já baixados pelo Windows Update. Atualizações pendentes serão baixadas de novo.",
    },
    thumbnails: {
      label: "Limpar Cache de Miniaturas",
      description: "Remove imagens em miniatura salvas em cache pelo Explorador de Arquivos.",
    },
    errorreports: {
      label: "Limpar Relatórios de Erros e Dumps",
      description: "Exclui relatórios de erros, logs de diagnóstico e arquivos crash dump.",
    },
    shadercache: {
      label: "Limpeza Profunda de Cache de Shaders",
      description:
        "Remove shaders compilados (DirectX, NVIDIA, AMD, Intel e Steam). Útil após trocar de driver ou com falhas gráficas; os jogos os recriam, o que pode causar travadinhas na primeira partida.",
    },
    browsercache: {
      label: "Limpar Cache de Navegadores",
      description:
        "Remove só o cache do Chrome, Edge, Brave, Vivaldi, Opera e Firefox. Senhas, cookies, logins e histórico ficam. Feche o navegador antes.",
    },
    ramstandby: {
      label: "Liberar Memória de Processos em Segundo Plano",
      description:
        "Reduz a memória de processos sem janela. O efeito é temporário e só ajuda quando falta RAM; não toca em jogos nem em programas abertos.",
    },
  },

  dns: {
    cloudflare: {
      description: "DNS ultra rápido, seguro e totalmente focado na privacidade do usuário.",
      features: ["Rápido", "Foco em Privacidade", "Seguro"],
    },
    gcore: {
      description: "Rotas e infraestrutura de baixíssima latência otimizadas para jogos online.",
      features: ["Baixa Latência", "Otimizado para Jogos", "Anycast"],
    },
    controld: {
      description: "DNS moderno de alta velocidade com política estrita de zero registro de logs.",
      features: ["Sem Logs", "Ultra Rápido", "Anycast"],
    },
    google: {
      description: "Serviço DNS global da Google, altamente confiável, estável e veloz.",
      features: ["Confiável", "Rápido", "Alta Disponibilidade"],
    },
    opendns: {
      description: "Serviço DNS da Cisco com filtragem de conteúdo e proteção contra phishing.",
      features: ["Filtro de Conteúdo", "Confiável", "Segurança"],
    },
    quad9: {
      description:
        "Bloqueia domínios maliciosos, sites de phishing e ameaças cibernéticas conhecidas.",
      features: ["Segurança", "Sem Logs", "Proteção Malware"],
    },
    cleanbrowsing: {
      description:
        "Bloqueia conteúdo adulto e domínios perigosos para uma navegação familiar segura.",
      features: ["Familiar", "Seguro", "Filtro Adulto"],
    },
    adguard: {
      description:
        "DNS com bloqueio integrado de anúncios, rastreadores e proteção de privacidade.",
      features: ["Bloqueador de Anúncios", "Privacidade", "Anti-Rastreamento"],
    },
    automatic: {
      description:
        "Usa os servidores DNS padrão fornecidos pelo seu roteador ou provedor de internet (ISP).",
      features: ["Padrão", "Fornecido pelo Provedor", "Sem Configuração"],
    },
    custom: {
      description: "Configuração manual de servidores DNS primário e secundário.",
      features: ["Personalizado"],
    },
  },
}
