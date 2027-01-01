import { useEffect, useRef, useState } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Grid } from "@astryxdesign/core/Grid";
import { Link } from "@astryxdesign/core/Link";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { messages, type Locale } from "./messages";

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
            <Text size="sm">{kind === "run" ? v : clock(v)}</Text>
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
                <Text color="secondary">{info}</Text>
              </VStack>
              <span className="feature-arrow">
                <Icon icon="chevronRight" />
              </span>
            </HStack>
          </button>
        ))}
      </VStack>
      {mobile ? (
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
            <Text color="secondary">{t.demo}</Text>
            <Demo key={kind} kind={kind} t={t} />
          </VStack>
        </BottomSheet>
      ) : (
        <Dialog width={440} isOpen={open} onOpenChange={setOpen} padding={5}>
          <DialogHeader title={title} subtitle={t.demo} onOpenChange={setOpen} />
          <Demo key={kind} kind={kind} t={t} />
        </Dialog>
      )}
    </Theme>
  );
}

function Prompt({ cloud, t, guide }: { cloud: boolean; t: Copy; guide: string }) {
  const preview = useRef<HTMLDetailsElement>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 2300);
    return () => clearTimeout(timer);
  }, [status]);
  const prompt = cloud ? t.cloudPrompt(guide) : t.prompt;
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus(t.copied);
    } catch {
      if (!preview.current) return;
      preview.current.open = true;
      const range = document.createRange();
      range.selectNodeContents(preview.current.querySelector("p")!);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      setStatus(t.manual);
    }
  }
  return (
    <VStack gap={3} hAlign="start">
      <Text as="p">{cloud ? t.cloudHint : t.agentHint}</Text>
      <span data-prompt>
        <Button
          size="lg"
          variant="primary"
          icon={<Icon icon="copy" />}
          label={t.copyPrompt}
          onClick={copy}
        />
      </span>
      <details ref={preview} id="agent-prompt">
        <summary>{t.previewPrompt}</summary>
        <p>{prompt}</p>
      </details>
      <output aria-live="polite">{status}</output>
    </VStack>
  );
}

export function Setup({ lang, repo }: { repo: string } & Locale) {
  const t = messages(lang);
  const [mode, setMode] = useState("local");
  const cloud = mode === "cloud";
  const guide = cloud ? `${repo}/blob/main/CLOUDFLARE.md` : `${repo}#local-setup`;
  return (
    <Theme theme={neutralTheme} mode="light">
      <Grid columns={{ minWidth: 380, max: 2 }} gap={10}>
        <VStack gap={4} maxWidth={430}>
          <Heading level={2}>{t.setup}</Heading>
          <SegmentedControl label={t.setup} value={mode} onChange={setMode} layout="fill" size="lg">
            <SegmentedControlItem value="local" label={t.local} />
            <SegmentedControlItem value="cloud" label={t.remote} />
          </SegmentedControl>
          <Prompt key={mode} cloud={cloud} t={t} guide={guide} />
        </VStack>
        <VStack gap={4} hAlign="start">
          <Heading level={2}>{t.need}</Heading>
          {cloud ? (
            <Text as="p">{t.cloudNeed}</Text>
          ) : (
            <Text as="p">
              <Link href="https://nodejs.org/" hasUnderline>
                Node.js 24+
              </Link>
              , npm, Codex / OpenCode
            </Text>
          )}
          <Link href="https://connect.garmin.com/app/settings/personalApiToken" hasUnderline>
            {t.key}
          </Link>
          <Link hasUnderline href={guide}>
            {cloud ? t.cloudGuide : t.guide}
          </Link>
        </VStack>
      </Grid>
    </Theme>
  );
}
