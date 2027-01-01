export type Locale = { lang: "en" | "ru" | "hy" };
export const apps = [
  { value: "codex", label: "Codex", command: "run-analyzer-mcp connect codex" },
  { value: "opencode", label: "OpenCode", command: "run-analyzer-mcp connect opencode" },
  {
    value: "claude",
    label: "Claude Code",
    command: "claude mcp add --scope user pace -- run-analyzer-mcp",
  },
];
type App = (typeof apps)[number];
const en = {
  local: "Local",
  close: "Close",
  remote: "Cloud",
  cloudHint: (app: string) => `Paste into ${app} to connect ChatGPT via Cloudflare`,
  deploy: "Deploy your Cloudflare Worker",
  wrangler: " with Wrangler 4",
  restrict: "Allow only your email address",
  signIn: " and check that signed-out visitors can’t connect",
  connectChat: "Open ChatGPT Plugins",
  chooseServer: " and select",
  endpoint: "Paste your Worker’s HTTPS address and add",
  exampleUrl: "Example:",
  oauth:
    "Choose OAuth with dynamic client registration (DCR). Leave the client ID and client secret blank.",
  accessSettings:
    "Allow the exact redirect URL shown by ChatGPT in Cloudflare and set the four Worker access secrets",
  owner: "When Cloudflare asks you to sign in, use the email address from step 2",
  secret: "Save your Garmin key as a Worker secret",
  noChat: ". Never paste it into ChatGPT.",
  cloudPrompt: (
    guide: string,
    app: string,
  ) => `Help me use ${app} to connect Run Analyzer to ChatGPT through my Cloudflare Worker. Follow this guide:
${guide}
1. Check Node.js 24+, run-analyzer-mcp and Wrangler 4. Confirm my ChatGPT account supports custom MCP servers. Preview the deployment with --dry-run using an unused Worker name and namespace.
2. Show me the account, changes and potential costs. Wait for explicit approval before deploying or changing access. Restrict Cloudflare Access to my email and verify unauthenticated requests get the required 401 challenge.
3. Guide me through ChatGPT OAuth and verify owner access before enabling Garmin.
I’ll enter secrets in my terminal, Garmin key last. Never ask for secrets, read them, put them in commands or access Garmin data.`,
  demo: "Demo · Choose a week",
  days: ["Tue", "Thu", "Sun"],
  resting: "Resting heart rate",
  week: "Week",
  km: "km",
  pace: "min/km",
  sleepUnit: "h sleep",
  pulse: "bpm",
  setup: "Get started",
  agentHint: (app: string) => `Paste into ${app} · Enter your Garmin key only in your terminal`,
  copyPrompt: "Copy setup prompt",
  previewPrompt: "Read the prompt",
  promptTitle: "Prompt",
  prompt: ({ label, command, value }: App) => `Set up Run Analyzer locally for ${label}.
1. Check Node.js 24+, npm and the ${label} CLI. If Run Analyzer is missing, install it:
npm install -g run-analyzer-mcp
2. ${value === "claude" ? "Show me this command" : "Preview the change by running"}:
${command}${value === "claude" ? "" : " --dry-run"}
3. Send me this Garmin key link. Wait for me to complete setup in my own terminal:
https://connect.garmin.com/app/settings/personalApiToken
run-analyzer-mcp setup
4. Ask before adding or replacing pace for my account. Once I approve, run the command below or let me run it. Help me restart ${label} and check pace.
${command}
Never ask for my key, read secrets, put keys in commands or access Garmin data. I can use run-analyzer-mcp verify myself to approve reading one activity.`,
  faq: "Frequently asked questions",
  canEdit: "Can Run Analyzer change my Garmin data?",
  readOnly: "No. It can read your data, but it can’t edit or delete your activities.",
  who: "Who can see my training data?",
  account:
    "Your chat app and AI provider can see and store the results you request. These may include health data like heart rate and sleep.",
  whereKey: "Where is my Garmin key stored?",
  cloud: "Local setup keeps the key on your computer. With ",
  worker: "cloud setup",
  hosting: ", your own Cloudflare Worker stores the key and handles requests.",
  route: "Can my AI assistant see my GPS route?",
  gps: "No. Run Analyzer downloads your full Garmin activity file to calculate your pace for each kilometre. Even if Garmin recorded your route, Run Analyzer doesn’t send the GPS coordinates to your assistant.",
  remove: "How do I disconnect Garmin?",
  logout: "To remove the key from your computer’s credential store, run",
  revoke: ". Revoke the key in Garmin and delete any other copies, including Cloudflare secrets.",
  skip: "Skip to content",
  navSetup: "Setup",
  navPrivacy: "FAQ",
  headline: "Plan your",
  accent: "next race",
  start: "Get started",
  source: "View code on GitHub",
  license: "Read the MIT license",
  npm: "View package on npm",
  feedback: "Send feedback",
  security: "Report a vulnerability",
  legal: "Personal, non-commercial use · Unaffiliated with Garmin",
  where: "Where will you use it?",
  connect: "Connect",
  byHand: "Prefer manual setup?",
  terminal: "Run in your terminal",
  client: "Choose your assistant",
  restart: (app: string) => `Restart ${app} after connecting`,
  copy: "Copy",
  plan: "Training plan",
  planInfo: "Build a schedule around your goals and weekly distance",
  progress: "Running progress",
  progressInfo: "Compare pace and heart rate on similar runs",
  sleep: "Recovery",
  sleepInfo: "Track sleep and resting heart rate over four weeks",
  title: "Run Analyzer — Garmin Connect running analysis for AI assistants",
  intro:
    "Review up to 12 weeks of Garmin Connect runs and plan your training with your AI assistant",
  copied: "Copied",
  manual: "Copy the selected text",
};
const ru: typeof en = {
  local: "Локально",
  close: "Закрыть",
  remote: "В облаке",
  cloudHint: (app: string) => `Вставьте запрос в ${app}, чтобы подключить ChatGPT через Cloudflare`,
  deploy: "Разверните свой Cloudflare Worker",
  wrangler: " через Wrangler 4",
  restrict: "Разрешите вход только со своей почтой",
  signIn: " и проверьте, что без входа подключиться нельзя",
  connectChat: "Откройте плагины ChatGPT",
  chooseServer: " и выберите",
  endpoint: "Вставьте HTTPS-адрес своего Worker и добавьте в конце",
  exampleUrl: "Пример:",
  oauth:
    "Выберите OAuth с динамической регистрацией клиента (DCR). Оставьте поля Client ID и Client secret пустыми.",
  accessSettings:
    "В Cloudflare разрешите точный адрес перенаправления из ChatGPT и задайте четыре секрета Worker для входа",
  owner: "Когда Cloudflare предложит войти, укажите почту из шага 2",
  secret: "Сохраните ключ Garmin в секретах Worker",
  noChat: ". Не вставляйте его в ChatGPT.",
  cloudPrompt: (
    guide: string,
    app: string,
  ) => `Для настройки я использую ${app}. Помоги подключить Run Analyzer к ChatGPT через мой Cloudflare Worker по инструкции:
${guide}
1. Проверь Node.js 24+, run-analyzer-mcp, Wrangler 4 и поддержку своих MCP-серверов в ChatGPT. Подбери свободные имя Worker и пространство имён. Покажи результат --dry-run.
2. Укажи аккаунт, изменения и возможные расходы. Дождись моего разрешения на публикацию и изменение доступа. В Cloudflare Access разреши вход только по моей почте. Проверь ответ 401 с запросом авторизации без входа.
3. Помоги настроить OAuth в ChatGPT и проверить доступ владельца до подключения Garmin.
Секреты я введу сам в терминале, ключ Garmin — последним. Не запрашивай и не читай секреты, не вставляй их в команды и не обращайся к данным Garmin.`,
  demo: "Демо · Выберите неделю",
  days: ["Вт", "Чт", "Вс"],
  resting: "Пульс в покое",
  week: "Неделя",
  km: "км",
  pace: "мин/км",
  sleepUnit: "ч сна",
  pulse: "уд/мин",
  setup: "Настройка",
  agentHint: (app: string) => `Вставьте запрос в ${app} · Ключ Garmin вводите только в терминале`,
  copyPrompt: "Скопировать запрос",
  previewPrompt: "Прочитать запрос",
  promptTitle: "Запрос",
  prompt: ({ label, command, value }: App) => `Настрой Run Analyzer локально для ${label}.
1. Проверь Node.js 24+, npm и CLI ${label}. Если Run Analyzer не установлен, выполни:
npm install -g run-analyzer-mcp
2. ${value === "claude" ? "Покажи команду" : "Для предварительной проверки выполни"}:
${command}${value === "claude" ? "" : " --dry-run"}
3. Пришли ссылку на ключ Garmin и подожди, пока я выполню run-analyzer-mcp setup в своём терминале:
https://connect.garmin.com/app/settings/personalApiToken
4. Спроси разрешение на добавление или замену pace для моей учётной записи. После подтверждения выполни команду или дай её мне. Помоги перезапустить ${label} и проверить pace.
${command}
Не читай данные Garmin. Предложи мне при желании выполнить run-analyzer-mcp verify самостоятельно. Команда спросит разрешение прочитать одну тренировку.`,
  faq: "Частые вопросы",
  canEdit: "Может ли Run Analyzer изменить мои данные в Garmin?",
  readOnly:
    "Нет. У Run Analyzer есть доступ только на чтение. Изменить или удалить тренировку он не может.",
  who: "Кто видит данные моих тренировок?",
  account:
    "Чат и провайдер ИИ могут видеть и сохранять результаты ваших запросов. В них могут быть данные о здоровье, например о пульсе и сне.",
  whereKey: "Где хранится мой ключ Garmin?",
  cloud: "При локальной настройке ключ остаётся на компьютере. При ",
  worker: "настройке в облаке",
  hosting: " ключ хранится в вашем аккаунте Cloudflare, а запросы обрабатывает ваш Worker.",
  route: "Видит ли ИИ мой маршрут?",
  gps: "Нет. Чтобы рассчитать темп на каждом километре, Run Analyzer скачивает из Garmin полный файл тренировки. Даже если в файле есть GPS-координаты, Run Analyzer не передаёт их ИИ.",
  remove: "Как отключить Garmin?",
  logout: "Чтобы удалить ключ из хранилища на компьютере, выполните",
  revoke: ". Отзовите ключ в Garmin и удалите все копии, в том числе из секретов Cloudflare.",
  skip: "К содержанию",
  navSetup: "Настройка",
  navPrivacy: "Вопросы",
  headline: "План к",
  accent: "старту",
  start: "Начать",
  source: "Посмотреть код на GitHub",
  license: "Прочитать лицензию MIT",
  npm: "Открыть пакет на npm",
  feedback: "Оставить отзыв",
  security: "Сообщить об уязвимости",
  legal: "Для личного некоммерческого использования · Проект не связан с Garmin",
  where: "Где будете использовать?",
  connect: "Подключение",
  byHand: "Настроить вручную?",
  terminal: "Выполните в терминале",
  client: "Выберите помощника",
  restart: (app: string) => `После подключения перезапустите ${app}`,
  copy: "Скопировать",
  plan: "План тренировок",
  planInfo: "Учитывайте цель, свободные дни и недельный объём",
  progress: "Прогресс",
  progressInfo: "Сравнивайте темп и пульс на похожих пробежках",
  sleep: "Восстановление",
  sleepInfo: "Следите за сном и пульсом в покое за четыре недели",
  title: "Run Analyzer — анализ пробежек из Garmin Connect",
  intro:
    "Разберите с ИИ-ассистентом пробежки за 12 недель из Garmin Connect и составьте план тренировок",
  copied: "Скопировано",
  manual: "Скопируйте выделенный текст",
};
const hy: typeof en = {
  local: "Համակարգչում",
  close: "Փակել",
  remote: "Ամպում",
  cloudHint: (app: string) => `Ուղարկիր պրոմպտը ${app}-ին՝ ChatGPT-ն Cloudflare-ով միացնելու համար`,
  deploy: "Գործարկիր Cloudflare Worker-ը",
  wrangler: " Wrangler 4-ով",
  restrict: "Մուտքը թույլ տուր միայն քո էլ․ հասցեով",
  signIn: " ու ստուգիր, որ հաշվից դուրս գալուց հետո սերվերը նորից մուտք է պահանջում",
  connectChat: "Բացիր ChatGPT-ի Plugins բաժինը",
  chooseServer: " ու ընտրիր",
  endpoint: "Տեղադրիր քո Worker-ի HTTPS հասցեն ու վերջում ավելացրու",
  exampleUrl: "Օրինակ՝",
  oauth:
    "Ընտրիր OAuth՝ հաճախորդի դինամիկ գրանցմամբ (DCR)։ Client ID ու Client secret դաշտերը դատարկ թող։",
  accessSettings:
    "Cloudflare-ում թույլատրիր հենց ChatGPT-ի ցույց տված վերահղման հասցեն ու Worker-ի Secrets բաժնում ավելացրու մուտքի չորս տվյալները",
  owner: "Երբ Cloudflare-ը խնդրի մուտք գործել, նշիր երկրորդ քայլում դրածդ էլ․ հասցեն",
  secret: "Ավելացրու Garmin-ի բանալին Worker-ի Secrets բաժնում",
  noChat: "։ Այն մի՛ ուղարկիր ChatGPT-ին։",
  cloudPrompt: (
    guide: string,
    app: string,
  ) => `Կարգավորման համար օգտագործում եմ ${app}։ Օգնիր Run Analyzer-ը միացնել ChatGPT-ին իմ Cloudflare Worker-ով։ Հետևիր այս ուղեցույցին՝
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
  agentHint: (app: string) =>
    `Ուղարկիր պրոմպտը ${app}-ին · Garmin-ի բանալին գրիր միայն տերմինալում`,
  copyPrompt: "Պատճենել պրոմպտը",
  previewPrompt: "Տեսնել պրոմպտը",
  promptTitle: "Պրոմպտ",
  prompt: ({
    label,
    command,
    value,
  }: App) => `Օգնիր իմ համակարգչում Run Analyzer-ը միացնել ${label}-ին։
1. Ստուգիր՝ տեղադրվա՞ծ են Node.js 24+, npm ու իմ ընտրած ծրագրի CLI-ն։ Եթե Run Analyzer-ը չկա, տեղադրիր այս հրամանով՝
npm install -g run-analyzer-mcp
2. ${value === "claude" ? "Ցույց տուր այս հրամանը" : "Նախ ստուգիր՝ ինչ է փոխվելու։ Գործարկիր"}՝
${command}${value === "claude" ? "" : " --dry-run"}
3. Ուղարկիր Garmin-ի բանալին ստանալու հղումն ու սպասիր, մինչև իմ տերմինալում գործարկեմ run-analyzer-mcp setup՝
https://connect.garmin.com/app/settings/personalApiToken
4. Մինչև իմ հաշվում pace-ն ավելացնելը կամ փոխարինելը հարցրու՝ համաձա՞յն եմ։ Իմ համաձայնությամբ գործարկիր հրամանը կամ ուղարկիր ինձ։ Օգնիր նորից բացել ${label}-ը ու ստուգել pace-ը։
${command}
Բանալին մի հարցրու ու հրամաններում մի գրիր։ Գաղտնի տվյալները մի կարդա։
Garmin-ից տվյալներ մի վերցրու։ Եթե ուզեմ, ինքս կգործարկեմ run-analyzer-mcp verify։ Այն մեկ մարզման տվյալները կարդալուց առաջ թույլտվություն է հարցնում։`,
  faq: "Հաճախ տրվող հարցեր",
  canEdit: "Run Analyzer-ը կարո՞ղ է փոխել Garmin-ի իմ տվյալները",
  readOnly:
    "Ոչ։ Run Analyzer-ը կարող է միայն կարդալ տվյալներդ։ Այն չի կարող փոխել կամ ջնջել մարզումներդ։",
  who: "Ո՞վ է տեսնում մարզումներիս տվյալները",
  account:
    "Չատն ու AI-ի ծառայությունը կարող են տեսնել ու պահել հարցումներիդ պատասխանները։ Դրանք կարող են ներառել նաև առողջությանդ մասին տվյալներ, օրինակ՝ պուլսդ ու քունդ։",
  whereKey: "Որտե՞ղ է պահվում Garmin-ի բանալիս",
  cloud: "Եթե ծրագիրը միացնես համակարգչում, բանալին կմնա այնտեղ։ Եթե ընտրես ",
  worker: "ամպային տարբերակը",
  hosting: ", բանալին կպահվի քո Cloudflare հաշվում, իսկ հարցումներդ կմշակի քո Worker-ը։",
  route: "AI-ը տեսնո՞ւմ է իմ վազքի երթուղին",
  gps: "Ոչ։ Ամեն կիլոմետրի տեմպը հաշվելու համար Run Analyzer-ը Garmin-ից ներբեռնում է մարզման ամբողջ ֆայլը։ Նույնիսկ եթե ֆայլում GPS կոորդինատներ կան, Run Analyzer-ը դրանք չի փոխանցում AI-ին։",
  remove: "Ինչպե՞ս անջատեմ Garmin-ը",
  logout: "Համակարգչիդ գաղտնաբառերի պահոցից բանալին ջնջելու համար գործարկիր",
  revoke:
    " հրամանը։ Չեղարկիր բանալին նաև Garmin-ում ու ջնջիր մյուս պատճենները, այդ թվում՝ Cloudflare-ի Secrets բաժնից։",
  skip: "Անցնել բովանդակությանը",
  navSetup: "Միացնել",
  navPrivacy: "Հարցեր",
  headline: "Քո հաջորդ",
  accent: "մրցավազքը",
  start: "Միացնել",
  source: "Տեսնել կոդը GitHub-ում",
  license: "Կարդալ MIT լիցենզիան",
  npm: "Բացել փաթեթը npm-ում",
  feedback: "Կարծիք հայտնել",
  security: "Հայտնել խոցելիության մասին",
  legal:
    "Միայն անձնական, ոչ առևտրային օգտագործման համար · Run Analyzer-ն անկախ նախագիծ է և չի ներկայացնում Garmin-ը",
  where: "Որտե՞ղ ես օգտագործելու",
  connect: "Միացնել",
  byHand: "Ուզո՞ւմ ես ձեռքով միացնել",
  terminal: "Գործարկիր տերմինալում",
  client: "Ընտրիր օգնականդ",
  restart: (app: string) => `Հետո փակիր ու նորից բացիր ${app}-ը`,
  copy: "Պատճենել",
  plan: "Մարզումների պլան",
  planInfo: "Ասա՝ ինչի ես պատրաստվում ու որ օրերին կարող ես վազել",
  progress: "Առաջընթաց",
  progressInfo: "Համեմատիր տեմպդ նույն պուլսով վազելիս",
  sleep: "Վերականգնում",
  sleepInfo: "Տես՝ ոնց են փոխվել քունդ ու հանգստի պուլսդ վերջին 4 շաբաթում",
  title: "Run Analyzer — վազքի վերլուծություն ու մարզումների պլան",
  intro:
    "Միացրու Garmin Connect-ը, AI-ի հետ վերլուծիր վերջին 12 շաբաթվա վազքերդ ու պլանավորիր մարզումներդ",
  copied: "Պատճենվեց",
  manual: "Պատճենիր նշված տեքստը",
};
export const messages = (lang: Locale["lang"]) => ({ en, ru, hy })[lang];
