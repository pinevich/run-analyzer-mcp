import type { ReactNode } from "react";
import { CodeXml, MessageSquare, Package, Scale, ShieldAlert } from "lucide-react";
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
export const repo = "https://github.com/pinevich/run-analyzer-mcp";

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary>
        <Text size="lg" weight="semibold">
          {title}
        </Text>
        <Icon icon="chevronDown" />
      </summary>
      <Text as="p" display="block" color="secondary">
        {children}
      </Text>
    </details>
  );
}

function Faq({ lang }: Locale) {
  const t = messages(lang);
  return (
    <section id="privacy">
      <VStack gap={5} maxWidth={824}>
        <Heading level={2}>{t.faq}</Heading>
        <VStack gap={0}>
          <Question title={t.canEdit}>{t.readOnly}</Question>
          <Divider />
          <Question title={t.who}>{t.account}</Question>
          <Divider />
          <Question title={t.whereKey}>
            {t.cloud}
            <Link type="inherit" hasUnderline href={`${repo}/blob/main/CLOUDFLARE.md`}>
              {t.worker}
            </Link>
            {t.hosting}
          </Question>
          <Divider />
          <Question title={t.route}>{t.gps}</Question>
          <Divider />
          <Question title={t.remove}>
            {t.logout} <code>run-analyzer-mcp logout</code>
            {t.revoke}
          </Question>
        </VStack>
      </VStack>
    </section>
  );
}

export function Site({
  lang,
  base,
  intro,
  language,
  features,
  setup,
}: Locale & {
  base: string;
  intro: string;
  language?: ReactNode;
  features?: ReactNode;
  setup?: ReactNode;
}) {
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
          <Link size="lg" href="#setup">
            {t.navSetup}
          </Link>
          <Link size="lg" href="#privacy">
            {t.navPrivacy}
          </Link>
          {language}
        </HStack>
      </HStack>
      <main id="main">
        <Divider variant="strong" />
        <section>
          <Grid columns={{ minWidth: 390, max: 2 }} gap={10} align="center">
            <VStack gap={6} maxWidth={560}>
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
            {features}
          </Grid>
        </section>
        <Divider variant="strong" />
        <section id="setup">{setup}</section>
        <Divider variant="strong" />
        <Faq lang={lang} />
      </main>
      <Divider variant="strong" />
      <VStack as="footer" gap={4} paddingBlock={8}>
        <HStack wrap="wrap" gap={6} className="footer-links">
          {[
            { href: repo, label: t.source, icon: CodeXml },
            { href: `${repo}/blob/main/LICENSE`, label: t.license, icon: Scale },
            { href: "https://www.npmjs.com/package/run-analyzer-mcp", label: t.npm, icon: Package },
            { href: `${repo}/issues/new/choose`, label: t.feedback, icon: MessageSquare },
            { href: `${repo}/security/advisories/new`, label: t.security, icon: ShieldAlert },
          ].map(({ href, label, icon }) => (
            <Link key={href} href={href} weight="medium">
              <HStack as="span" gap={2} vAlign="center">
                <Icon icon={icon} size="sm" />
                {label}
              </HStack>
            </Link>
          ))}
        </HStack>
        <Text color="secondary">{t.legal}</Text>
      </VStack>
    </Theme>
  );
}
