import { messages, type Locale } from "./messages";
export const repo = "https://github.com/tUnknownLegend/run-analyzer-mcp";

export function examples(lang: Locale["lang"]) {
  const t = messages(lang);
  const km = t.km;
  return [
    {
      label: t.pace,
      question: t.half,
      answer: t.faster,
      values: [358, 352, 350, 345, 340, 342, 338, 336, 332, 327],
      unit: t.minutes,
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: t.hr,
      question: t.rate,
      answer: t.rateAnswer,
      values: [132, 137, 139, 143, 146, 145, 149, 152, 154, 158],
      unit: t.bpm,
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: t.volume,
      question: t.distance,
      answer: t.distanceAnswer,
      values: [20, 26, 22, 30, 28, 32],
      unit: km,
      axis: t.week,
      tool: "get_training_summary",
    },
  ];
}
