import { Selector } from "@astryxdesign/core/Selector";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

export default function Language({ ru }: { ru: boolean }) {
  const current = ru ? "ru" : "en";
  return (
    <Theme theme={neutralTheme} mode="light">
      <Selector
        label={ru ? "Язык" : "Language"}
        isLabelHidden
        variant="ghost"
        size="sm"
        width="8rem"
        value={current}
        options={[
          { value: "en", label: "English", icon: <span aria-hidden>🇬🇧</span> },
          { value: "ru", label: "Русский", icon: <span aria-hidden>🇷🇺</span> },
        ]}
        onChange={(value) => {
          if (!value || value === current) return;
          const url = new URL(import.meta.env.BASE_URL, location.origin);
          if (value === "ru") url.pathname += "ru/";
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
