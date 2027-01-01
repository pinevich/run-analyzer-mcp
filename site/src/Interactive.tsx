import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { apps, messages, type Locale } from "./messages";

type Copy = ReturnType<typeof messages>;

// Fictional weekly totals, comparable 5 km runs at 145 bpm and nightly averages.
const weeks = [
  { runs: [6, 8, 10], seconds: 355, sleep: 425, rest: 56 },
  { runs: [7, 9, 11], seconds: 351, sleep: 445, rest: 54 },
  { runs: [8, 10, 12], seconds: 346, sleep: 435, rest: 55 },
  { runs: [6, 7, 10], seconds: 340, sleep: 460, rest: 53 },
];
const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
const total = (runs: number[]) => runs.reduce((a, b) => a + b, 0);

function Demo({ kind, t }: { kind: string; t: Copy }) {
  const [week, setWeek] = useState("0");
  const { runs, rest } = weeks[Number(week)];
  const values = weeks.map((w) =>
    kind === "run" ? total(w.runs) : kind === "effort" ? w.seconds : w.sleep,
  );
  const max = Math.max(...values);
  const detail =
    kind === "run"
      ? runs.map((km, i) => `${t.days[i]} ${km} ${t.km}`).join(" · ")
      : kind === "effort"
        ? `5 ${t.km} · 145 ${t.pulse}`
        : `${t.resting} · ${rest} ${t.pulse}`;
  const unit = kind === "run" ? t.km : kind === "effort" ? t.pace : t.sleepUnit;
  return (
    <VStack gap={4}>
      <div className="week-chart" aria-hidden="true">
        {values.map((v, i) => (
          <div key={i} className={String(i) === week ? "selected" : ""}>
            <Text>{kind === "run" ? v : clock(v)}</Text>
            <span style={{ height: `${Math.round((84 * v) / max)}px` }} />
          </div>
        ))}
      </div>
      <SegmentedControl layout="fill" label={t.week} value={week} onChange={setWeek}>
        {weeks.map((_, i) => (
          <SegmentedControlItem key={i} value={String(i)} label={String(i + 1)} />
        ))}
      </SegmentedControl>
      <VStack gap={1} aria-live="polite" aria-atomic="true">
        <Text as="p" size="xl" weight="bold">
          {t.week} {Number(week) + 1} · {kind === "run" ? total(runs) : clock(values[Number(week)])}{" "}
          {unit}
        </Text>
        <Text as="p" color="secondary">
          {detail}
        </Text>
      </VStack>
    </VStack>
  );
}

export function Features({ lang }: Locale) {
  const t = messages(lang);
  const rows = [
    ["run", t.plan, t.planInfo],
    ["effort", t.progress, t.progressInfo],
    ["rest", t.sleep, t.sleepInfo],
  ] as const;
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [kind, title] = rows[active];
  const trigger = useRef<HTMLButtonElement>(null);
  function show(index: number, button: HTMLButtonElement) {
    trigger.current = button;
    setActive(index);
    setMobile(window.matchMedia("(max-width: 720px)").matches);
    setOpen(true);
  }
  return (
    <Theme theme={neutralTheme} mode="light">
      <VStack id="features" gap={8}>
        {rows.map(([art, title, info], i) => (
          <button
            type="button"
            key={art}
            aria-haspopup="dialog"
            onClick={(e) => show(i, e.currentTarget)}
          >
            <HStack as="span" gap={3} vAlign="center">
              <img src={`${import.meta.env.BASE_URL}${art}.svg`} width="260" height="128" alt="" />
              <VStack as="span" gap={1}>
                <Text size="xl" weight="bold">
                  {title}
                </Text>
                <Text size="lg" color="secondary">
                  {info}
                </Text>
              </VStack>
              <span className="feature-arrow">
                <Icon icon="chevronRight" />
              </span>
            </HStack>
          </button>
        ))}
      </VStack>
      <Preview {...{ mobile, title, open, setOpen, trigger, t }} subtitle={t.demo}>
        <Demo key={kind} kind={kind} t={t} />
      </Preview>
    </Theme>
  );
}

function Preview({
  mobile,
  title,
  open,
  setOpen,
  trigger,
  t,
  subtitle,
  children,
}: {
  mobile: boolean;
  title: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger: RefObject<HTMLButtonElement | null>;
  t: Copy;
  subtitle?: string;
  children: ReactNode;
}) {
  return mobile ? (
    <BottomSheet
      label={title}
      height="hug"
      padding={5}
      isOpen={open}
      onOpenChange={setOpen}
      finalFocusRef={trigger}
    >
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center" gap={2}>
          <Heading level={2}>{title}</Heading>
          <Button
            isIconOnly
            variant="ghost"
            icon={<Icon icon="close" />}
            label={t.close}
            onClick={() => setOpen(false)}
          />
        </HStack>
        {subtitle && <Text color="secondary">{subtitle}</Text>}
        {children}
      </VStack>
    </BottomSheet>
  ) : (
    <Dialog
      width={subtitle ? 440 : 680}
      maxHeight={subtitle ? "75dvh" : "86dvh"}
      isOpen={open}
      onOpenChange={setOpen}
      padding={5}
    >
      <DialogHeader title={title} subtitle={subtitle} onOpenChange={setOpen} />
      {children}
    </Dialog>
  );
}

function select(source: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(source);
  window.getSelection()?.removeAllRanges();
  window.getSelection()?.addRange(range);
}

function useCopy(t: Copy) {
  const [status, setStatus] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 2300);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy(text: string, fallback: () => void) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus({ message: t.copied });
    } catch {
      fallback();
      setStatus({ message: t.manual });
    }
  }
  return { copy, status: status?.message };
}

type CopyAction = ReturnType<typeof useCopy>["copy"];

function Prompt({
  app,
  cloud,
  t,
  guide,
  copy,
}: {
  app: (typeof apps)[number];
  cloud: boolean;
  t: Copy;
  guide: string;
  copy: CopyAction;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const copyTrigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [manual, setManual] = useState(false);
  const dialogCopy = useCopy(t);
  const lines = (cloud ? t.cloudPrompt(guide, app.label) : t.prompt(app)).split("\n");
  const text = lines
    .map((line, i) =>
      i && !/^(https:\/\/|npm |run-analyzer-mcp |claude mcp )/.test(line) ? `\n${line}` : line,
    )
    .join("\n");
  function show(fallback: boolean) {
    setMobile(window.matchMedia("(max-width: 720px)").matches);
    setManual(fallback);
    setOpen(true);
  }
  useEffect(() => {
    if (open && manual && preview.current) select(preview.current);
  }, [open, manual]);
  return (
    <VStack gap={3} hAlign="start">
      <HStack gap={2} vAlign="center" wrap="wrap">
        <span data-prompt>
          <Button
            ref={copyTrigger}
            size="lg"
            variant="primary"
            icon={<Icon icon="copy" />}
            label={t.copyPrompt}
            onClick={() => copy(text, () => show(true))}
          />
        </span>
        <span data-prompt>
          <Button
            ref={trigger}
            variant="ghost"
            label={t.previewPrompt}
            icon={<Icon icon="chevronRight" />}
            onClick={() => show(false)}
          />
        </span>
      </HStack>
      <div className="alternatives">
        {apps.flatMap((a) =>
          [t.agentHint, t.cloudHint].map((hint, i) => (
            <Text
              as="p"
              color="secondary"
              key={`${a.value}-${i}`}
              aria-hidden={a !== app || Boolean(i) !== cloud}
            >
              {hint(a.label)}
            </Text>
          )),
        )}
      </div>
      <Preview
        {...{ mobile, open, setOpen, t }}
        trigger={manual ? copyTrigger : trigger}
        title={t.promptTitle}
      >
        {manual && <Text weight="bold">{t.manual}</Text>}
        <div id="agent-prompt" ref={preview}>
          {text.split("\n\n").map((block, i) => {
            const [paragraph, ...details] = block.split("\n");
            const number = paragraph.match(/^\d+\. /)?.[0];
            return (
              <div key={i} className={number ? "prompt-step" : undefined}>
                {number && <strong>{number}</strong>}
                <div>
                  {paragraph.slice(number?.length ?? 0)}
                  {details.map((detail) =>
                    detail.startsWith("https://") ? (
                      <a key={detail} href={detail} target="_blank" rel="noreferrer">
                        {detail}
                      </a>
                    ) : (
                      <code key={detail}>{detail}</code>
                    ),
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="prompt-footer">
          <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
            <span role="status">{dialogCopy.status}</span>
            <Button
              size="lg"
              variant="primary"
              label={t.copyPrompt}
              icon={<Icon icon={dialogCopy.status === t.copied ? "checkDouble" : "copy"} />}
              onClick={() =>
                dialogCopy.copy(text, () => {
                  if (preview.current) select(preview.current);
                })
              }
            />
          </HStack>
        </div>
      </Preview>
      <noscript>
        <details>
          <summary>{t.previewPrompt}</summary>
          <p>{text}</p>
        </details>
      </noscript>
    </VStack>
  );
}

function Command({
  command,
  copy,
  t,
  variants,
}: {
  command: string;
  copy: CopyAction;
  t: Copy;
  variants?: string[];
}) {
  const source = useRef<HTMLElement>(null);
  return (
    <HStack
      className="command"
      gap={2}
      vAlign="center"
      hAlign="between"
      paddingInline={3}
      paddingBlock={1}
    >
      <div className="alternatives">
        <code ref={source}>{command}</code>
        {variants
          ?.filter((v) => v !== command)
          .map((v) => (
            <code key={v} aria-hidden="true">
              {v}
            </code>
          ))}
      </div>
      <Button
        variant="ghost"
        isIconOnly
        label={`${t.copy}: ${command}`}
        icon={<Icon icon="copy" />}
        onClick={() =>
          copy(command, () => {
            if (source.current) select(source.current);
          })
        }
      />
    </HStack>
  );
}

function Manual({
  app,
  t,
  cloud,
  copy,
  guide,
}: {
  app: (typeof apps)[number];
  t: Copy;
  cloud: boolean;
  copy: CopyAction;
  guide: string;
}) {
  return (
    <details className="manual">
      <summary>{t.byHand}</summary>
      <div id="manual-steps" className="alternatives">
        <ol inert={!cloud} aria-hidden={!cloud}>
          <li>
            <Link type="inherit" href={`${guide}#1-check-the-build`} hasUnderline>
              {t.deploy}
            </Link>
            {t.wrangler}
          </li>
          <li>
            <Link type="inherit" href={`${guide}#3-require-owner-sign-in`} hasUnderline>
              {t.restrict}
            </Link>
            {t.signIn}
          </li>
          <li>
            <Link
              type="inherit"
              href="https://chatgpt.com/plugins"
              target="_blank"
              rel="noreferrer"
              hasUnderline
            >
              {t.connectChat}
            </Link>
            {t.chooseServer} <strong>+ → Add custom MCP server</strong>
          </li>
          <li>
            {t.endpoint} <code>/mcp</code>
            <span className="worker-example">
              {t.exampleUrl} <code>https://my-pace.example.workers.dev/mcp</code>
            </span>
          </li>
          <li>{t.oauth}</li>
          <li>
            <Link
              type="inherit"
              href={`${guide}#4-verify-access-and-set-the-five-secrets`}
              hasUnderline
            >
              {t.accessSettings}
            </Link>
          </li>
          <li>{t.owner}</li>
          <li>
            <Link
              type="inherit"
              href={`${guide}#4-verify-access-and-set-the-five-secrets`}
              hasUnderline
            >
              {t.secret}
            </Link>
            {t.noChat}
          </li>
        </ol>
        <div inert={cloud} aria-hidden={cloud}>
          <VStack gap={2}>
            <Text>{t.terminal}</Text>
            {["npm install -g run-analyzer-mcp", "run-analyzer-mcp setup"].map((command) => (
              <Command key={command} command={command} copy={copy} t={t} />
            ))}
            <Command
              command={app.command}
              variants={apps.map((a) => a.command)}
              copy={copy}
              t={t}
            />
            <div className="alternatives">
              {apps.map((a) => (
                <Text key={a.value} color="secondary" aria-hidden={a !== app}>
                  {t.restart(a.label)}
                </Text>
              ))}
            </div>
          </VStack>
        </div>
      </div>
    </details>
  );
}

function Step({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <div className="setup-step">
      <HStack gap={4} vAlign="center">
        <span className="step-number" aria-hidden="true">
          {number}
        </span>
        <Heading level={3}>{title}</Heading>
      </HStack>
      {children}
    </div>
  );
}

export function Setup({ lang, repo }: { repo: string } & Locale) {
  const t = messages(lang);
  const [mode, setMode] = useState("local");
  const [app, setApp] = useState(apps[0]);
  const cloud = mode === "cloud";
  const guide = `${repo}/blob/main/CLOUDFLARE.md`;
  const { copy, status } = useCopy(t);
  return (
    <Theme theme={neutralTheme} mode="light">
      <VStack gap={8}>
        <Heading level={2}>{t.setup}</Heading>
        <Step number="01" title={t.where}>
          <SegmentedControl label={t.where} value={mode} onChange={setMode} layout="fill" size="lg">
            <SegmentedControlItem value="local" label={t.local} />
            <SegmentedControlItem value="cloud" label={t.remote} />
          </SegmentedControl>
        </Step>
        <Step number="02" title={t.client}>
          <SegmentedControl
            label={t.client}
            value={app.value}
            onChange={(v) => setApp(apps.find((a) => a.value === v) ?? apps[0])}
            layout="fill"
            size="lg"
          >
            {apps.map((a) => (
              <SegmentedControlItem key={a.value} value={a.value} label={a.label} />
            ))}
          </SegmentedControl>
        </Step>
        <Step number="03" title={t.connect}>
          <VStack gap={2}>
            <Prompt key={mode} {...{ cloud, t, guide, copy, app }} />
            <Manual {...{ cloud, t, guide, copy, app }} />
          </VStack>
        </Step>
      </VStack>
      <output aria-live="polite">
        {status === t.copied && <Icon icon="checkDouble" />}
        {status}
      </output>
    </Theme>
  );
}
