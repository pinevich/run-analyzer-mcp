import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Link } from "@astryxdesign/core/Link";

import "@astryxdesign/theme-neutral/fonts.css";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";

import { messages, type Locale } from "./messages";
const repo = "https://github.com/tUnknownLegend/run-analyzer-mcp";

function Features({ lang }: Locale) {
  const t = messages(lang);
  return (
    <VStack id="features" gap={8}>
      {[
        ["run", t.plan, t.planInfo],
        ["effort", t.progress, t.progressInfo],
        ["rest", t.sleep, t.sleepInfo],
      ].map(([art, title, description]) => (
        <HStack key={art} gap={4} vAlign="center">
          <img src={`${import.meta.env.BASE_URL}${art}.svg`} width="260" height="128" alt="" />
          <VStack gap={1}>
            <Heading level={2}>{title}</Heading>
            <Text as="p" color="secondary">
              {description}
            </Text>
          </VStack>
        </HStack>
      ))}
    </VStack>
  );
}

function Setup({ lang }: Locale) {
  const t = messages(lang);
  return (
    <section id="setup">
      <Grid columns={{ minWidth: 380, max: 2 }} gap={10}>
        <VStack as="header" gap={5} maxWidth={430}>
          <Heading level={2}>{t.setup}</Heading>
          <VStack gap={3} hAlign="start">
            <Text as="p">{t.agentHint}</Text>
            <span className="copy" data-prompt>
              <Button
                size="lg"
                variant="primary"
                icon={<Icon icon="copy" />}
                label={t.copyPrompt}
              />
            </span>
            <details id="agent-prompt">
              <summary>{t.previewPrompt}</summary>
              <p>{t.prompt}</p>
            </details>
          </VStack>
        </VStack>
        <VStack gap={4} hAlign="start">
          <Heading level={2}>{t.need}</Heading>
          <Text as="p">
            <Link href="https://nodejs.org/" hasUnderline>
              Node.js 24+
            </Link>
            , npm, Codex / OpenCode
          </Text>
          <Link href="https://connect.garmin.com/app/settings/personalApiToken" hasUnderline>
            {t.key}
          </Link>
          <Link hasUnderline href={`${repo}#local-setup`}>
            {t.guide}
          </Link>
          <Link hasUnderline href={`${repo}/blob/main/CLOUDFLARE.md`}>
            ChatGPT · Cloudflare
          </Link>
        </VStack>
      </Grid>
      <output aria-live="polite" />
    </section>
  );
}

function Privacy({ lang }: Locale) {
  const t = messages(lang);
  return (
    <section id="privacy">
      <Grid columns={{ minWidth: 380, max: 2 }} gap={10}>
        <Heading level={2}>{t.who}</Heading>
        <VStack gap={4}>
          <Text as="p">{t.account}</Text>
          <details>
            <summary>{t.dataDetails}</summary>
            <VStack gap={4} paddingBlock={4}>
              <Text as="p">{t.gps}</Text>
              <Text as="p">
                {t.cloud}
                <Link hasUnderline href={`${repo}/blob/main/CLOUDFLARE.md`}>
                  {t.worker}
                </Link>
                {t.hosting}
              </Text>
              <Text as="p">
                <code>run-analyzer-mcp logout</code>
                {t.logout}
              </Text>
              <Text as="p" color="secondary">
                {t.storage}
                <Link
                  hasUnderline
                  href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection"
                >
                  GitHub Pages
                </Link>
                {t.logs}
              </Text>
            </VStack>
          </details>
        </VStack>
      </Grid>
    </section>
  );
}

export function Site({
  lang,
  base,
  intro,
  language,
}: Locale & { base: string; intro: string; language?: ReactNode }) {
  const t = messages(lang);
  return (
    <Theme theme={neutralTheme} mode="light">
      <a className="skip" href="#main">
        {t.skip}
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
          <Link href="#setup">{t.navSetup}</Link>
          <Link href="#privacy">{t.navPrivacy}</Link>
          {language}
        </HStack>
      </HStack>
      <main id="main">
        <Divider variant="strong" />
        <section>
          <Grid columns={{ minWidth: 390, max: 2 }} gap={10} align="center">
            <VStack gap={6} maxWidth={560}>
              <Text type="code">{t.open}</Text>
              <Heading level={1} type="display-1">
                {t.headline}
                <br />
                <em>{t.accent}</em>
              </Heading>
              <Text as="p" size="xl" color="secondary" textWrap="pretty">
                {intro}
              </Text>
              <HStack gap={3} wrap="wrap">
                <Button
                  size="lg"
                  variant="primary"
                  href="#setup"
                  label={t.start}
                  endContent={<Icon icon="arrowDown" size="sm" />}
                />
                <Button
                  size="lg"
                  href={repo}
                  label="GitHub"
                  endContent={<Icon icon="externalLink" size="sm" />}
                />
              </HStack>
            </VStack>
            <Features lang={lang} />
          </Grid>
        </section>
        <Divider variant="strong" />
        <Setup lang={lang} />
        <Divider variant="strong" />
        <Privacy lang={lang} />
      </main>
      <Divider variant="strong" />
      <VStack as="footer" gap={4} paddingBlock={8}>
        <HStack wrap="wrap" gap={5}>
          <Link href={repo}>GitHub</Link>
          <Link href={`${repo}/blob/main/LICENSE`}>MIT</Link>
          <Link href="https://www.npmjs.com/package/run-analyzer-mcp">npm</Link>
          <Link href={`${repo}/issues/new/choose`}>{t.feedback}</Link>
          <Link href={`${repo}/security/advisories/new`}>{t.security}</Link>
        </HStack>
        <Text color="secondary">{t.legal}</Text>
      </VStack>
    </Theme>
  );
}
