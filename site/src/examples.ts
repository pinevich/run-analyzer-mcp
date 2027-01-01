export const repo = "https://github.com/tUnknownLegend/run-analyzer-mcp";

export function examples(ru: boolean) {
  const km = ru ? "км" : "km";
  return [
    {
      label: ru ? "Темп" : "Pace",
      question: ru ? "Какая половина быстрее?" : "Which half was faster?",
      answer: ru
        ? "Вторая — на 1:10. Первые 5 км за 29:05, вторые за 27:55."
        : "The second, by 1:10. You ran the first 5 km in 29:05 and the next 5 in 27:55.",
      values: [358, 352, 350, 345, 340, 342, 338, 336, 332, 327],
      unit: ru ? "мин/км" : "min/km",
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: ru ? "Пульс" : "Heart rate",
      question: ru ? "Как менялся пульс на дистанции?" : "How did my heart rate change?",
      answer: ru
        ? "В среднем 132 уд/мин на первом километре и 158 на последнем."
        : "You averaged 132 bpm in the first kilometre and 158 in the last.",
      values: [132, 137, 139, 143, 146, 145, 149, 152, 154, 158],
      unit: ru ? "уд/мин" : "bpm",
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: ru ? "Объём" : "Volume",
      question: ru ? "Сколько я пробежал за неделю?" : "How far did I run last week?",
      answer: ru
        ? "32 км. Это на 4 км больше, чем неделей раньше."
        : "32 km, up 4 km from the previous week.",
      values: [20, 26, 22, 30, 28, 32],
      unit: km,
      axis: ru ? "Неделя" : "Week",
      tool: "get_training_summary",
    },
  ];
}
