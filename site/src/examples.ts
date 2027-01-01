import { messages, type Locale } from "./messages";
export const repo = "https://github.com/tUnknownLegend/run-analyzer-mcp";

export function examples(lang: Locale["lang"]) {
  const t = messages(lang);
  const km = t.km;
  return [
    {
      kind: "volume",
      label: t.volume,
      question: t.distance,
      answer: t.distanceAnswer,
      // Four-week averages: 20, 24 and 30 km.
      values: [18, 20, 23, 19, 23, 25, 27, 21, 28, 30, 32, 30],
      unit: km,
      axis: t.week,
    },
    {
      kind: "pace",
      label: t.pace,
      question: t.half,
      answer: t.faster,
      values: [358, 352, 350, 345, 340, 342, 338, 336, 332, 327],
      unit: t.minutes,
      axis: km,
    },
    {
      kind: "heart",
      label: t.hr,
      question: t.rate,
      answer: t.rateAnswer,
      values: [132, 137, 139, 143, 146, 145, 149, 152, 154, 158],
      unit: t.bpm,
      axis: km,
    },
  ];
}
