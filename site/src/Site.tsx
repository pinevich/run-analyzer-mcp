import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Link } from "@astryxdesign/core/Link";
import { repo } from "./examples";
import "@astryxdesign/theme-neutral/fonts.css";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";

type Locale = { ru: boolean };

function Features({ ru }: Locale) {
  const rows = ru
    ? [
        ["Как я бежал в гору?", "Темп, высота и пульс каждые 10–60 секунд. Нужен FIT."],
        ["Сколько заняла длительная?", "Доля самой длинной пробежки в недельном километраже."],
        ["Я стал больше спать?", "Средняя длительность сна и число ночей с данными за неделю."],
      ]
    : [
        [
          "How did I pace the climb?",
          "Pace, elevation and heart rate every 10–60 seconds. Requires FIT.",
        ],
        ["How big was my long run?", "Your longest run as a percentage of weekly distance."],
        ["Am I sleeping more?", "Weekly sleep averages and the number of nights recorded."],
      ];
  return (
    <section id="features">
      <VStack gap={8}>
        <Heading level={2}>{ru ? "Ещё вопросы" : "More questions"}</Heading>
        <Grid columns={{ minWidth: 260, max: 3 }} gap={8}>
          {rows.map(([q, a]) => (
            <VStack key={q} gap={3}>
              <Heading level={3}>{q}</Heading>
              <Text as="p" color="secondary">
                {a}
              </Text>
            </VStack>
          ))}
        </Grid>
        <Link href={`${repo}#what-to-ask`} hasUnderline>
          {ru ? "Все примеры (EN)" : "All examples"}
        </Link>
      </VStack>
    </section>
  );
}

function Snippet({ code, ru }: Locale & { code: string }) {
  return (
    <pre>
      <code>{code}</code>
      <span hidden>
        <Button size="sm" variant="secondary" label={ru ? "Копировать" : "Copy"} />
      </span>
    </pre>
  );
}

function Setup({ ru }: Locale) {
  const steps = [
    [ru ? "Установка" : "Install", "npm install -g run-analyzer-mcp"],
    [ru ? "Сохраните ключ" : "Save your key", "run-analyzer-mcp setup"],
    [ru ? "Проверьте доступ" : "Verify access", "run-analyzer-mcp verify"],
    [
      ru ? "Выберите клиент" : "Choose one client",
      "run-analyzer-mcp connect codex",
      "run-analyzer-mcp connect opencode",
    ],
  ];
  const config = JSON.stringify(
    { mcpServers: { pace: { command: "run-analyzer-mcp", args: ["--fit"] } } },
    null,
    2,
  );
  return (
    <section id="setup">
      <Grid columns={{ minWidth: 380, max: 2 }} gap={10}>
        <VStack as="header" gap={5} maxWidth={430}>
          <Heading level={2}>{ru ? "Настройка" : "Get started"}</Heading>
          <Text as="p">
            <Link href="https://nodejs.org/" hasUnderline>
              Node.js 24+
            </Link>
            , npm,{" "}
            <Link href="https://connect.garmin.com/app/settings/personalApiToken" hasUnderline>
              {ru ? "личный ключ Garmin" : "Garmin Personal API key"}
            </Link>
            {ru ? " и клиент MCP с поддержкой stdio." : " and a stdio MCP client."}
          </Text>
          <Text as="p" color="secondary">
            {ru
              ? "Введите ключ только по скрытому запросу в терминале. Нужны Связка ключей macOS, Диспетчер учётных данных Windows или Linux Secret Service."
              : "Enter your key only at the hidden terminal prompt. Setup uses macOS Keychain, Windows Credential Manager or Linux Secret Service."}
          </Text>
          <Text as="p" color="secondary">
            {ru
              ? "Проверка читает одну тренировку с вашего разрешения."
              : "Verification asks permission to read one activity."}
          </Text>
          <Link hasUnderline href={`${repo}#local-setup`}>
            {ru ? "Инструкция (EN)" : "Setup guide"}
          </Link>
        </VStack>
        <VStack gap={5}>
          {steps.map(([title, ...commands], i) => (
            <VStack key={title} gap={2}>
              <Heading level={3}>
                {i + 1}. {title}
              </Heading>
              {commands.map((code) => (
                <Snippet key={code} code={code} ru={ru} />
              ))}
            </VStack>
          ))}
          <Text as="p">
            {ru
              ? "Сначала установите CLI клиента. Для разбивки по километрам добавьте "
              : "Install the client CLI first. For splits, add "}
            <code>--fit</code>
            {ru ? " к команде подключения." : " to the connect command."}
          </Text>
          <Text as="p">
            {ru
              ? "В новом чате включите pace и спросите: «Покажи последние три пробежки»."
              : "Enable pace in a new chat. Ask “Show my last three runs.”"}
          </Text>
          <details>
            <summary>{ru ? "Другие клиенты: JSON с FIT" : "Other clients: JSON with FIT"}</summary>
            <VStack paddingBlock={3} gap={3}>
              <Text as="p">
                {ru
                  ? "Для клиентов с mcpServers. Убедитесь, что команда есть в PATH."
                  : "For clients using mcpServers. The command must be on PATH."}
              </Text>
              <Snippet code={config} ru={ru} />
            </VStack>
          </details>
        </VStack>
      </Grid>
      <output aria-live="polite" />
    </section>
  );
}

function Privacy({ ru }: Locale) {
  return (
    <section id="privacy">
      <Grid columns={{ minWidth: 380, max: 2 }} gap={10}>
        <Heading level={2}>{ru ? "Кто видит данные?" : "Who sees your data?"}</Heading>
        <VStack gap={4}>
          <Text as="p">
            {ru
              ? "Локальный сервер читает данные одного аккаунта Garmin с вашим ключом. Сервис чата и поставщик модели могут видеть и хранить ответы, включая данные о здоровье."
              : "Your local server reads one Garmin account with your key. Your chat service and model provider can see and retain the results, including health data."}
          </Text>
          <Text as="p">
            {ru
              ? "С флагом --fit сервер скачивает весь файл тренировки. В нём могут быть координаты. Инструменты не возвращают GPS-трек."
              : "With --fit, the server downloads the full activity file, which may contain coordinates. Tools omit the GPS track."}
          </Text>
          <Text as="p">
            {ru ? "Для ChatGPT в браузере " : "For ChatGPT on the web, "}
            <Link hasUnderline href={`${repo}/blob/main/CLOUDFLARE.md`}>
              {ru ? "разверните свой Worker" : "deploy your own Worker"}
            </Link>
            {ru
              ? ". Ваш ключ и обработка данных остаются в вашем аккаунте Cloudflare."
              : ". Your Cloudflare account hosts the key and processes requests."}
          </Text>
          <Text as="p">
            <code>run-analyzer-mcp logout</code>
            {ru
              ? " удаляет ключ из хранилища ОС. Отзовите ключ в Garmin и отдельно удалите остальные копии."
              : " removes the OS credential. Revoke the key at Garmin and delete other copies separately."}
          </Text>
          <Text as="p" color="secondary">
            {ru
              ? "Сайт запоминает язык в браузере. Нет аналитики и запросов к Garmin. "
              : "This site saves your language in your browser. No analytics or Garmin requests. "}
            <Link
              hasUnderline
              href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection"
            >
              GitHub Pages
            </Link>
            {ru
              ? " записывает IP-адреса в целях безопасности."
              : " logs IP addresses for security."}
          </Text>
        </VStack>
      </Grid>
    </section>
  );
}

// Astro passes the named language slot separately from the static chart.
export function Site({
  ru,
  base,
  intro,
  children,
  language,
}: Locale & { base: string; intro: string; children: ReactNode; language?: ReactNode }) {
  return (
    <Theme theme={neutralTheme} mode="light">
      <a className="skip" href="#main">
        {ru ? "К содержанию" : "Skip to content"}
      </a>
      <HStack
        as="header"
        className="masthead"
        hAlign="between"
        vAlign="center"
        wrap="wrap"
        paddingBlock={5}
        gap={3}
      >
        <HStack gap={2} vAlign="center">
          <img src={`${base}mark.svg`} width="34" height="34" alt="" />
          <Text size="xl" weight="bold">
            Run Analyzer
          </Text>
        </HStack>
        <HStack as="nav" gap={5} vAlign="center" wrap="wrap">
          <Link href="#features">{ru ? "Вопросы" : "Examples"}</Link>
          <Link href="#setup">{ru ? "Настройка" : "Setup"}</Link>
          <Link href="#privacy">{ru ? "О данных" : "Privacy"}</Link>
          {language}
        </HStack>
      </HStack>
      <main id="main">
        <Divider variant="strong" />
        <section>
          <Grid columns={{ minWidth: 390, max: 2 }} gap={10} align="center">
            <VStack gap={6} maxWidth={560}>
              <Text type="code">
                {ru ? "MCP-сервер с открытым кодом" : "Open-source MCP server"}
              </Text>
              <Heading level={1} type="display-1">
                {ru ? "О беге" : "Ask about"}
                <br />
                <em>{ru ? "в цифрах." : "your runs."}</em>
              </Heading>
              <Text as="p" size="xl" color="secondary" textWrap="pretty">
                {intro}
              </Text>
              <HStack gap={3} wrap="wrap">
                <Button
                  size="lg"
                  variant="primary"
                  href="#setup"
                  label={ru ? "Начать" : "Get started"}
                />
                <Button size="lg" href={repo} label={ru ? "Код на GitHub ↗" : "View on GitHub ↗"} />
              </HStack>
            </VStack>
            {children}
          </Grid>
        </section>
        <Divider variant="strong" />
        <Features ru={ru} />
        <Divider variant="strong" />
        <Setup ru={ru} />
        <Divider variant="strong" />
        <Privacy ru={ru} />
      </main>
      <Divider variant="strong" />
      <VStack as="footer" gap={4} paddingBlock={8}>
        <HStack wrap="wrap" gap={5}>
          <Link href={repo}>GitHub</Link>
          <Link href={`${repo}/blob/main/LICENSE`}>MIT</Link>
          <Link href="https://www.npmjs.com/package/run-analyzer-mcp">npm</Link>
          <Link href={`${repo}/issues/new/choose`}>{ru ? "Обратная связь" : "Feedback"}</Link>
          <Link href={`${repo}/security/advisories/new`}>
            {ru ? "Сообщить об уязвимости" : "Report a vulnerability"}
          </Link>
        </HStack>
        <Text color="secondary">
          {ru
            ? "Для личного некоммерческого использования. Проект не связан с Garmin."
            : "Personal, non-commercial use. Unaffiliated with Garmin."}
        </Text>
      </VStack>
    </Theme>
  );
}
