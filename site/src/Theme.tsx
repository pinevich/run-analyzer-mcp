import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Layout";
import { repo } from "./examples";
import "@astryxdesign/theme-neutral/fonts.css";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";

export function PageTheme({ children }: { children: ReactNode }) {
  return (
    <Theme theme={neutralTheme} mode="light">
      {children}
    </Theme>
  );
}

export function Actions({ ru }: { ru: boolean }) {
  return (
    <PageTheme>
      <HStack gap={3} wrap="wrap">
        <Button size="lg" variant="primary" href="#setup" label={ru ? "Начать" : "Get started"} />
        <Button size="lg" href={repo} label={ru ? "Код на GitHub ↗" : "View on GitHub ↗"} />
      </HStack>
    </PageTheme>
  );
}
