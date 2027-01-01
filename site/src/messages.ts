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
  local: "Համակարգչում",
  close: "Փակել",
  remote: "Ամպում",
  cloudHint:
    "ChatGPT-ն Cloudflare-ով միացնելու համար ուղարկիր այս պրոմպտը Codex-ին, OpenCode-ին կամ Claude Code-ին։",
  deploy: "Գործարկիր Cloudflare Worker-ը",
  wrangler: " Wrangler 4-ով։",
  restrict: "Մուտքը թույլ տուր միայն քո էլ․ հասցեով։",
  signIn: " Դուրս արի հաշվից ու ստուգիր, որ սերվերը նորից մուտք է պահանջում։",
  connectChat: "Միացրու ChatGPT-ն",
  owner: " OAuth-ով։ Մուտք գործիր քո հաշվով, հետո ",
  secret: "ավելացրու Garmin-ի բանալին Worker-ի Secrets բաժնում։",
  cloudPrompt: (
    guide: string,
  ) => `Օգնիր Run Analyzer-ը միացնել ChatGPT-ին իմ Cloudflare Worker-ով։ Հետևիր այս ուղեցույցին՝
${guide}
1. Ստուգիր՝ տեղադրվա՞ծ են Node.js 24+, run-analyzer-mcp ու Wrangler 4։ Ճշտիր՝ իմ ChatGPT հաշվով կարո՞ղ եմ ավելացնել իմ MCP սերվերը։ Ընտրիր չօգտագործված անուն ու namespace ID։ Ցույց տուր --dry-run-ի արդյունքը։
2. Ասա՝ որ հաշվում ինչ ես փոխելու ու որքան կարող է դա արժենալ։ Առանց իմ համաձայնության ոչինչ մի հրապարակիր ու մուտքի կարգավորումները մի փոխիր։ Cloudflare Access-ում մուտքը թույլ տուր միայն իմ էլ․ հասցեով։ Ստուգիր, որ առանց մուտք գործելու սերվերը վերադարձնում է 401 ու պահանջում է նույնականացում։
3. Օգնիր ChatGPT-ում կարգավորել OAuth-ը։ Մինչև Garmin-ը միացնելը ստուգենք, որ միայն ես կարող եմ մուտք գործել։
Գաղտնի տվյալները ես կգրեմ իմ տերմինալում։ Garmin-ի բանալին կավելացնեմ վերջում։ Գաղտնի տվյալներ մի հարցրու, մի կարդա ու մի գրիր հրամաններում։ Garmin-ից տվյալներ մի վերցրու։`,
  demo: "Դեմո · Ընտրիր շաբաթը",
  days: ["Երք", "Հնգ", "Կիր"],
  resting: "Պուլսը հանգստի պահին",
  week: "Շաբաթ",
  km: "կմ",
  pace: "րոպե/կմ",
  sleepUnit: "ժ քուն",
  pulse: "զարկ/րոպե",
  setup: "Ինչպե՞ս միացնել",
  agentHint:
    "Ուղարկիր պրոմպտը Codex-ին, OpenCode-ին կամ Claude Code-ին։ Garmin-ի բանալին գրիր միայն տերմինալում։",
  copyPrompt: "Պատճենել պրոմպտը",
  previewPrompt: "Տեսնել պրոմպտը",
  prompt: `Օգնիր իմ համակարգչում Run Analyzer-ը միացնել Codex-ին, OpenCode-ին կամ Claude Code-ին։ Եթե չգիտես՝ որն եմ օգտագործում, հարցրու։
1. Ստուգիր՝ տեղադրվա՞ծ են Node.js 24+, npm ու իմ ընտրած ծրագրի CLI-ն։ Եթե Run Analyzer-ը չկա, տեղադրիր այս հրամանով՝
npm install -g run-analyzer-mcp
2. Claude Code-ի համար ցույց տուր այս հրամանը՝
${claudeCommand}
Codex-ի կամ OpenCode-ի դեպքում նախ ցույց տուր՝ ինչ է փոխվելու։ <client>-ի փոխարեն գրիր codex կամ opencode ու գործարկիր՝
run-analyzer-mcp connect <client> --dry-run
Մինչև իմ հաշվում pace-ն ավելացնելը կամ փոխարինելը հարցրու՝ համաձա՞յն եմ։
3. Ուղարկիր ինձ Garmin-ի բանալին ստանալու հղումը՝
https://connect.garmin.com/app/settings/personalApiToken
Ասա, որ իմ տերմինալում գործարկեմ run-analyzer-mcp setup ու սպասիր, մինչև ավարտեմ։ Բանալին չատում մի հարցրու ու հրամաններում մի գրիր։ Գաղտնի տվյալները մի կարդա։
4. Իմ համաձայնությամբ գործարկիր միացման հրամանն առանց --dry-run-ի կամ ուղարկիր ինձ, որ ինքս գործարկեմ։ Օգնիր նորից բացել ծրագիրն ու ստուգել՝ pace-ը միացե՞լ է։
Garmin-ից տվյալներ մի վերցրու։ Եթե ուզեմ, ինքս կգործարկեմ run-analyzer-mcp verify։ Այն մեկ մարզման տվյալները կարդալուց առաջ թույլտվություն է հարցնում։`,
  who: "Ո՞վ է տեսնում տվյալներդ",
  dataDetails: "Ի՞նչ է պահվում ու ինչպե՞ս ջնջել բանալին",
  account:
    "Բանալին պահվում է քո համակարգչում կամ Cloudflare-ի քո հաշվում։ Չատի ու AI-ի ծառայությունները կարող են տեսնել ու պահել արդյունքները, այդ թվում՝ առողջությանդ մասին տվյալները։",
  gps: "Եթե միացնես --fit-ը, Run Analyzer-ը կներբեռնի մարզման ամբողջ ֆայլը։ Այն կարող է GPS կոորդինատներ պարունակել։ Երթուղին չատ չի փոխանցվում։",
  cloud: "ChatGPT-ն բրաուզերում օգտագործելու համար ",
  worker: "միացրու քո Cloudflare Worker-ը",
  hosting: "։ Այդ դեպքում Cloudflare-ը պահում է բանալիդ ու մշակում հարցումներդ։",
  logout:
    " հրամանը ջնջում է բանալին համակարգչիդ գաղտնաբառերի պահոցից։ Չեղարկիր այն նաև Garmin-ում ու ջնջիր մյուս պատճենները։",
  storage:
    "Բրաուզերը հիշում է ընտրածդ լեզուն։ Կայքը չի հետևում այցելություններին ու հարցումներ չի ուղարկում Garmin-ին։ ",
  logs: "-ն անվտանգության համար գրանցում է IP հասցեները։",
  skip: "Անցնել բովանդակությանը",
  navSetup: "Միացնել",
  navPrivacy: "Տվյալներ",
  open: "Բաց կոդով · Տվյալներդ չի փոխում",
  headline: "Քո հաջորդ",
  accent: "մրցավազքը",
  start: "Միացնել",
  feedback: "Կարծիք հայտնել",
  security: "Հայտնել խոցելիության մասին",
  legal:
    "Միայն անձնական, ոչ առևտրային օգտագործման համար։ Run Analyzer-ն անկախ նախագիծ է և չի ներկայացնում Garmin-ը։",
  ai: "AI-ի օգնությամբ",
  recommended: "Առաջարկում ենք",
  byHand: "Ձեռքով միացնել",
  terminal: "Գործարկիր տերմինալում",
  client: "Ծրագիր",
  restart: (app: string) => `Հետո փակիր ու նորից բացիր ${app}-ը։`,
  copy: "Պատճենել",
  plan: "Մարզումների պլան",
  planInfo: "Ասա՝ ինչի ես պատրաստվում ու որ օրերին կարող ես վազել։",
  progress: "Առաջընթաց",
  progressInfo: "Համեմատիր տեմպդ նույն պուլսով վազելիս։",
  sleep: "Վերականգնում",
  sleepInfo: "Տես՝ ոնց են փոխվել քունդ ու հանգստի պուլսդ վերջին 4 շաբաթում։",
  title: "Run Analyzer — վազքի վերլուծություն ու մարզումների պլան",
  intro:
    "Միացրու Garmin Connect-ը։ AI-ի հետ վերլուծիր վերջին 12 շաբաթվա վազքերդ ու պլանավորիր մարզումներդ։",
  copied: "Պատճենվեց",
  manual: "Պատճենիր նշված տեքստը։",
};
export const messages = (lang: Locale["lang"]) => ({ en, ru, hy })[lang];
