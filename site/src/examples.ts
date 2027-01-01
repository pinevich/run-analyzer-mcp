export const repo = "https://github.com/tUnknownLegend/run-analyzer-mcp";

export function examples(ru: boolean) {
  const km = ru ? "км" : "km";
  return [
    {
      label: ru ? "Темп" : "Pace",
      question: ru ? "На второй половине я ускорился?" : "Did I run the second half faster?",
      answer: ru
        ? "Да, на 1:10. Первые 5 км заняли 29:05, вторые — 27:55. Последний километр был самым быстрым."
        : "Yes, by 1:10. You ran the first 5 km in 29:05 and the second in 27:55. Your last kilometre was the fastest.",
      values: [358, 352, 350, 345, 340, 342, 338, 336, 332, 327],
      unit: ru ? "мин/км" : "min/km",
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: ru ? "Пульс" : "Heart rate",
      question: ru ? "Как менялся пульс на дистанции?" : "How did my heart rate change?",
      answer: ru
        ? "Средний пульс за километр вырос со 132 до 158 уд/мин. На последних трёх километрах он был выше 150."
        : "Your average heart rate per kilometre rose from 132 to 158 bpm. It stayed above 150 bpm for the last three splits.",
      values: [132, 137, 139, 143, 146, 145, 149, 152, 154, 158],
      unit: ru ? "уд/мин" : "bpm",
      axis: km,
      tool: "get_activity_splits",
    },
    {
      label: ru ? "Объём" : "Volume",
      question: ru ? "Я стал бегать больше?" : "Am I running more each week?",
      answer: ru
        ? "На прошлой неделе вы пробежали 32 км, на 4 км больше предыдущей. За шесть недель объём дважды снижался."
        : "You ran 32 km last week, up 4 km from the week before. Across six weeks, your distance dipped twice.",
      values: [20, 26, 22, 30, 28, 32],
      unit: km,
      axis: ru ? "Неделя" : "Week",
      tool: "get_training_summary",
    },
  ];
}
