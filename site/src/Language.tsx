import { Selector } from "@astryxdesign/core/Selector";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

import type { Locale } from "./messages";

export default function Language({ lang: current }: Locale) {
  return (
    <Theme theme={neutralTheme} mode="light">
      <Selector
        label={{ en: "Language", ru: "Язык", hy: "Լեզու" }[current]}
        isLabelHidden
        variant="ghost"
        size="sm"
        width="10.5rem"
        value={current}
        options={[
          { value: "en", label: "English", icon: <span aria-hidden>🇬🇧</span> },
          { value: "ru", label: "Русский", icon: <span aria-hidden>🇷🇺</span> },
          { value: "hy", label: "Հայերեն", icon: <span aria-hidden>🇦🇲</span> },
        ]}
        onChange={(value) => {
          if (!value || value === current) return;
          const url = new URL(import.meta.env.BASE_URL, location.origin);
          if (value !== "en") url.pathname += `${value}/`;
          url.hash = location.hash;
          try {
            localStorage.setItem("run-analyzer.language", value);
          } catch {
            if (value === "en") url.searchParams.set("lang", "en");
          }
          location.assign(url);
        }}
      />
    </Theme>
  );
}
