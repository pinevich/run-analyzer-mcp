export type Locale = { lang: "en" | "ru" | "hy" };
export const claudeCommand = "claude mcp add --scope user pace -- run-analyzer-mcp";
const en = {
  local: "Local",
  close: "Close",
  remote: "Cloud",
  cloudHint: "Paste this into Codex, OpenCode or Claude Code to set up ChatGPT with Cloudflare.",
  deploy: "Deploy your Cloudflare Worker",
  wrangler: " with Wrangler 4.",
  restrict: "Allow only your email address.",
  signIn: " Check that signed-out visitors can’t connect.",
  connectChat: "Connect ChatGPT",
  owner: " via OAuth. Confirm you can sign in, then ",
  secret: "save your Garmin key as a Worker secret.",
  cloudPrompt: (
    guide: string,
  ) => `Help me connect Run Analyzer to ChatGPT through my own Cloudflare Worker. Follow ${guide}.
1. Check Node.js 24+, run-analyzer-mcp and Wrangler 4. Confirm my ChatGPT account supports custom MCP servers. Preview the deployment with --dry-run using an unused Worker name and namespace.
2. Show me the account, changes and potential costs. Wait for explicit approval before deploying or changing access. Restrict Cloudflare Access to my email and verify unauthenticated requests get the required 401 challenge.
3. Guide me through ChatGPT OAuth registration and verify owner access before enabling Garmin. I will enter secrets privately in my terminal, Garmin key last. Never request or read secrets, put them in commands or access Garmin data.`,
  demo: "Demo · Choose a week",
  days: ["Tue", "Thu", "Sun"],
  resting: "Resting heart rate",
  week: "Week",
  km: "km",
  pace: "min/km",
  sleepUnit: "h sleep",
  pulse: "bpm",
  setup: "Get started",
  agentHint:
    "Paste this into Codex, OpenCode or Claude Code. Enter your Garmin key only in your terminal.",
  copyPrompt: "Copy setup prompt",
  previewPrompt: "Read the prompt",
  prompt: `Set up Run Analyzer locally for Codex, OpenCode or Claude Code. If unsure, ask which one.
1. Check Node.js 24+, npm and the client CLI. If Run Analyzer is missing, run npm install -g run-analyzer-mcp.
2. For Claude Code, show me this command: ${claudeCommand}
For Codex or OpenCode, preview run-analyzer-mcp connect <client> with --dry-run, using codex or opencode. Ask before adding or replacing pace for my user account.
3. Guide me through run-analyzer-mcp setup in my own terminal. Point me to https://connect.garmin.com/app/settings/personalApiToken. Never ask for my key in chat, inspect secrets or put the key in a command. Wait for me to finish.
4. After approval, run the chosen registration command without --dry-run or give me the exact command to run in my terminal. Help me restart the app and check pace.
Do not read Garmin data. Offer run-analyzer-mcp verify as an optional check I can run myself. It asks before reading one activity.`,
  who: "Who sees your data?",
  dataDetails: "Activity files, hosting and key removal",
  account:
    "Your key is stored on your computer or in your Cloudflare account. Your chat app and AI provider can see and store results, including health data.",
  gps: "With --fit, the server downloads the full activity file, which may contain coordinates. Tools omit the GPS track.",
  cloud: "For ChatGPT on the web, ",
  worker: "deploy your own Worker",
  hosting: ". Your Cloudflare account hosts the key and processes requests.",
  logout:
    " removes the OS credential. Revoke the key at Garmin and delete other copies separately.",
  storage: "This site saves your language in your browser. No analytics or Garmin requests. ",
  logs: " logs IP addresses for security.",
  skip: "Skip to content",
  navSetup: "Setup",
  navPrivacy: "Privacy",
  open: "Read-only access · Open source",
  headline: "Plan your",
  accent: "next race.",
  start: "Get started",
  feedback: "Feedback",
  security: "Report a vulnerability",
  legal: "Personal, non-commercial use. Unaffiliated with Garmin.",
  ai: "With AI",
  recommended: "Recommended",
  byHand: "Manual setup",
  terminal: "Run in your terminal",
  client: "Installed app",
  restart: (app: string) => `Restart ${app} after connecting.`,
  copy: "Copy",
  plan: "Training plan",
  planInfo: "Build a schedule around your goals and weekly distance.",
  progress: "Running progress",
  progressInfo: "Compare pace and heart rate on similar runs.",
  sleep: "Recovery",
  sleepInfo: "Track sleep and resting heart rate over four weeks.",
  title: "Run Analyzer — Garmin Connect running analysis for AI assistants",
  intro:
    "Review up to 12 weeks of Garmin Connect runs and plan your training with your AI assistant.",
  copied: "Copied",
  manual: "Copy the selected text.",
};
const ru: typeof en = {
  local: "Локально",
  close: "Закрыть",
  remote: "В облаке",
  cloudHint:
    "Вставьте запрос в Codex, OpenCode или Claude Code для подключения ChatGPT через Cloudflare.",
  deploy: "Разверните свой Cloudflare Worker",
  wrangler: " через Wrangler 4.",
  restrict: "Разрешите вход только со своей почтой.",
  signIn: " Проверьте, что без входа подключиться нельзя.",
  connectChat: "Подключите ChatGPT",
  owner: " через OAuth. Убедитесь, что можете войти, затем ",
  secret: "сохраните ключ Garmin в секретах Worker.",
  cloudPrompt: (
    guide: string,
  ) => `Помоги подключить Run Analyzer к ChatGPT через мой Cloudflare Worker по инструкции ${guide}.
1. Проверь Node.js 24+, run-analyzer-mcp, Wrangler 4 и поддержку своих MCP-серверов в ChatGPT. Подбери свободные имя Worker и пространство имён. Покажи результат --dry-run.
2. Укажи аккаунт, изменения и возможные расходы. Дождись моего разрешения на публикацию и изменение доступа. В Cloudflare Access разреши вход только по моей почте. Проверь ответ 401 с запросом авторизации без входа.
3. Помоги настроить OAuth в ChatGPT и проверить доступ владельца до подключения Garmin. Секреты я введу сам в терминале, ключ Garmin — последним. Не запрашивай и не читай секреты, не вставляй их в команды и не обращайся к данным Garmin.`,
  demo: "Демо · Выберите неделю",
  days: ["Вт", "Чт", "Вс"],
  resting: "Пульс в покое",
  week: "Неделя",
  km: "км",
  pace: "мин/км",
  sleepUnit: "ч сна",
  pulse: "уд/мин",
  setup: "Настройка",
  agentHint:
    "Вставьте запрос в Codex, OpenCode или Claude Code. Ключ Garmin вводите только в терминале.",
  copyPrompt: "Скопировать запрос",
  previewPrompt: "Прочитать запрос",
  prompt: `Настрой Run Analyzer локально для Codex, OpenCode или Claude Code. Если неясно, уточни выбор.
1. Проверь Node.js 24+, npm и CLI клиента. Если Run Analyzer не установлен, выполни npm install -g run-analyzer-mcp.
2. Для Claude Code покажи команду: ${claudeCommand}
Для Codex или OpenCode выполни run-analyzer-mcp connect <client> --dry-run, заменив <client> на codex или opencode. Спроси разрешение на добавление или замену pace для моей учётной записи.
3. Предложи мне выполнить run-analyzer-mcp setup в моём терминале. Дай ссылку https://connect.garmin.com/app/settings/personalApiToken. Не запрашивай ключ в чате, не читай секреты и не вставляй ключ в команды. Дождись моего подтверждения.
4. С моего согласия выполни выбранную команду подключения без --dry-run или дай мне точную команду для терминала. Помоги перезапустить приложение и проверить pace.
Не читай данные Garmin. Предложи мне при желании выполнить run-analyzer-mcp verify самостоятельно. Команда спросит разрешение прочитать одну тренировку.`,
  who: "Кто видит данные?",
  dataDetails: "Файлы тренировок, хостинг и удаление ключа",
  account:
    "При локальной установке ключ хранится на компьютере. Чат и поставщик ИИ могут видеть и хранить запрошенные данные о здоровье.",
  gps: "С флагом --fit сервер скачивает весь файл тренировки. В нём могут быть координаты. Инструменты не возвращают GPS-трек.",
  cloud: "Для ChatGPT в браузере ",
  worker: "разверните свой Worker",
  hosting: ". Ваш ключ и обработка данных остаются в вашем аккаунте Cloudflare.",
  logout:
    " удаляет ключ из хранилища ОС. Отзовите ключ в Garmin и отдельно удалите остальные копии.",
  storage: "Сайт запоминает язык в браузере. Нет аналитики и запросов к Garmin. ",
  logs: " записывает IP-адреса в целях безопасности.",
  skip: "К содержанию",
  navSetup: "Настройка",
  navPrivacy: "О данных",
  open: "Только чтение · Открытый код",
  headline: "План к",
  accent: "старту.",
  start: "Начать",
  feedback: "Обратная связь",
  security: "Сообщить об уязвимости",
  legal: "Для личного некоммерческого использования. Проект не связан с Garmin.",
  ai: "С ИИ",
  recommended: "Рекомендуем",
  byHand: "Настройка вручную",
  terminal: "Выполните в терминале",
  client: "Приложение",
  restart: (app: string) => `После подключения перезапустите ${app}.`,
  copy: "Скопировать",
  plan: "План тренировок",
  planInfo: "Учитывайте цель, свободные дни и недельный объём.",
  progress: "Прогресс",
  progressInfo: "Сравнивайте темп и пульс на похожих пробежках.",
  sleep: "Восстановление",
  sleepInfo: "Следите за сном и пульсом в покое за четыре недели.",
  title: "Run Analyzer — анализ пробежек из Garmin Connect",
  intro:
    "Разберите с ИИ-ассистентом пробежки за 12 недель из Garmin Connect и составьте план тренировок.",
  copied: "Скопировано",
  manual: "Скопируйте выделенный текст.",
};
const hy: typeof en = {
  local: "Տեղային",
  close: "Փակել",
  remote: "Ամպային",
  cloudHint:
    "Տեղադրեք հարցումը Codex-ում, OpenCode-ում կամ Claude Code-ում՝ ChatGPT-ն Cloudflare-ի միջոցով միացնելու համար։",
  deploy: "Գործարկեք ձեր Cloudflare Worker-ը",
  wrangler: " Wrangler 4-ի միջոցով։",
  restrict: "Մուտքը թույլատրեք միայն ձեր էլ․ հասցեով։",
  signIn: " Ստուգեք, որ առանց մուտքի միանալ հնարավոր չէ։",
  connectChat: "Միացրեք ChatGPT-ն",
  owner: " OAuth-ի միջոցով։ Ստուգեք մուտքը, ապա ",
  secret: "պահեք Garmin-ի բանալին Worker-ի գաղտնի տվյալներում։",
  cloudPrompt: (
    guide: string,
  ) => `Օգնիր Run Analyzer-ը միացնել ChatGPT-ին իմ Cloudflare Worker-ի միջոցով։ Հետևիր ուղեցույցին՝ ${guide}։
1. Ստուգիր Node.js 24+, run-analyzer-mcp, Wrangler 4 և սեփական MCP սերվերների աջակցությունը ChatGPT-ում։ Ընտրիր ազատ Worker անուն և անվանատարածք։ Ցույց տուր --dry-run-ի արդյունքը։
2. Նշիր հաշիվը, փոփոխություններն ու հնարավոր ծախսերը։ Մինչև հրապարակելը կամ հասանելիությունը փոխելը սպասիր իմ թույլտվությանը։ Cloudflare Access-ում թույլատրիր միայն իմ էլ․ հասցեն։ Ստուգիր, որ առանց մուտք գործելու պատասխանը 401 է՝ նույնականացման պահանջով։
3. Օգնիր կարգավորել OAuth-ը ChatGPT-ում և ստուգել սեփականատիրոջ մուտքը մինչև Garmin-ը միացնելը։ Գաղտնի տվյալներն անձամբ կմուտքագրեմ իմ տերմինալում, Garmin-ի բանալին՝ վերջում։ Մի խնդրիր և մի կարդա գաղտնի տվյալները, մի գրիր դրանք հրամաններում և մի կարդա Garmin-ի տվյալները։`,
  demo: "Դեմո · Ընտրեք շաբաթը",
  days: ["Երք", "Հնգ", "Կիր"],
  resting: "Զարկերակը հանգստի ժամանակ",
  week: "Շաբաթ",
  km: "կմ",
  pace: "ր/կմ",
  sleepUnit: "ժ քուն",
  pulse: "զարկ/ր",
  setup: "Սկսել",
  agentHint:
    "Հարցումը տեղադրեք Codex-ում, OpenCode-ում կամ Claude Code-ում։ Garmin-ի բանալին մուտքագրեք միայն ձեր տերմինալում։",
  copyPrompt: "Պատճենել հարցումը",
  previewPrompt: "Կարդալ հարցումը",
  prompt: `Կարգավորիր Run Analyzer-ը տեղային եղանակով Codex-ի, OpenCode-ի կամ Claude Code-ի համար։ Եթե պարզ չէ՝ որն է, հարցրու ինձ։
1. Ստուգիր Node.js 24+, npm և հաճախորդի CLI-ն։ Եթե Run Analyzer-ը տեղադրված չէ, կատարիր npm install -g run-analyzer-mcp։
2. Claude Code-ի համար ցույց տուր հրամանը՝ ${claudeCommand}
Codex-ի կամ OpenCode-ի համար կատարիր run-analyzer-mcp connect <client> --dry-run՝ <client>-ի փոխարեն նշելով codex կամ opencode։ Նախքան pace-ն ավելացնելը կամ փոխարինելը հարցրու թույլտվությունս։
3. Առաջարկիր ինձ իմ տերմինալում կատարել run-analyzer-mcp setup։ Տուր այս հղումը՝ https://connect.garmin.com/app/settings/personalApiToken։ Մի խնդրիր բանալին զրույցում, մի կարդա գաղտնի տվյալները և բանալին մի գրիր հրամաններում։ Սպասիր իմ հաստատմանը։
4. Իմ համաձայնությամբ կատարիր ընտրված հրամանն առանց --dry-run-ի կամ տուր ինձ ճշգրիտ հրամանը տերմինալի համար։ Օգնիր վերագործարկել ծրագիրը և ստուգել pace-ը։
Մի կարդա Garmin-ի տվյալները։ Առաջարկիր ինձ ցանկության դեպքում ինքնուրույն կատարել run-analyzer-mcp verify։ Հրամանը մեկ մարզման տվյալները կարդալուց առաջ թույլտվություն է հարցնում։`,
  who: "Ո՞վ է տեսնում տվյալները",
  dataDetails: "Ֆայլեր, հոսթինգ և բանալու հեռացում",
  account:
    "Տեղային տեղադրման դեպքում բանալին ձեր համակարգչում է։ Զրույցի ծառայությունն ու ԱԲ մատակարարը կարող են տեսնել ու պահել ձեր հարցրած առողջական տվյալները։",
  gps: "--fit ընտրանքով սերվերը ներբեռնում է մարզման ամբողջ ֆայլը։ Այն կարող է պարունակել կոորդինատներ։ Գործիքները չեն վերադարձնում GPS երթուղին։",
  cloud: "ChatGPT-ի վեբ տարբերակի համար ",
  worker: "գործարկեք ձեր Worker-ը",
  hosting: "։ Բանալին պահվում է ձեր Cloudflare հաշվում, որտեղ մշակվում են հարցումները։",
  logout:
    " հրամանը ջնջում է բանալին համակարգի պահոցից։ Չեղարկեք այն նաև Garmin-ում և ջնջեք մյուս պատճենները։",
  storage:
    "Կայքը հիշում է լեզուն դիտարկիչում։ Այցերի վերլուծություն չի կատարվում։ Կայքը հարցումներ չի ուղարկում Garmin-ին։ ",
  logs: "-ն անվտանգության նպատակով գրանցում է IP հասցեները։",
  skip: "Անցնել բովանդակությանը",
  navSetup: "Կարգավորում",
  navPrivacy: "Տվյալներ",
  open: "Միայն ընթերցում · Բաց կոդով",
  headline: "Հաջորդ",
  accent: "մրցավազքը",
  start: "Սկսել",
  feedback: "Կարծիքներ",
  security: "Հայտնել խոցելիության մասին",
  legal: "Անձնական, ոչ առևտրային օգտագործման համար։ Նախագիծը կապված չէ Garmin-ի հետ։",
  ai: "ԱԲ օգնականով",
  recommended: "Խորհուրդ ենք տալիս",
  byHand: "Ձեռքով կարգավորում",
  terminal: "Կատարեք տերմինալում",
  client: "Ծրագիր",
  restart: (app: string) => `Միացումից հետո վերագործարկեք ${app}-ը։`,
  copy: "Պատճենել",
  plan: "Մարզումների պլան",
  planInfo: "Հաշվի առեք ձեր նպատակը, ազատ օրերն ու շաբաթական վազքի ծավալը։",
  progress: "Առաջընթաց",
  progressInfo: "Համեմատեք տեմպն ու սրտի զարկերը նման վազքերի ժամանակ։",
  sleep: "Վերականգնում",
  sleepInfo: "Հետևեք քնին և հանգստի զարկերակին չորս շաբաթվա ընթացքում։",
  title: "Run Analyzer — վազքի վերլուծություն Garmin Connect-ի տվյալներով",
  intro:
    "ԱԲ օգնականի հետ վերլուծեք Garmin Connect-ում գրանցված վերջին 12 շաբաթվա վազքերը և պլանավորեք մարզումները։",
  copied: "Պատճենված է",
  manual: "Պատճենեք ընտրված տեքստը։",
};
export const messages = (lang: Locale["lang"]) => ({ en, ru, hy })[lang];
