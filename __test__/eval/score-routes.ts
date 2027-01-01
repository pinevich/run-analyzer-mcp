import { readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

async function metadata() {
  const client = new Client({ name: "pace-router", version: "0.1.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["__test__/stdio.ts", "--season"],
      }),
    );
    const { tools } = await client.listTools();
    return tools.map((t) => `${t.name}: ${t.description}`).join(" ");
  } finally {
    await client.close();
  }
}

// Keep the answer key out of the model input. Score only after all decisions.
const fit = process.argv.includes("--fit");
const sol = process.argv.includes("--sol");
const source = fit
  ? sol
    ? "./FIT-SOL.md"
    : "./FIT-EVAL.md"
  : sol
    ? "./SOL-EVAL.md"
    : "./VALIDATION.md";
const document = readFileSync(new URL(source, import.meta.url), "utf8");
const questions = document.split("## Questions and acceptable calls")[1]?.split("\n## ")[0];
if (!questions) throw Error("Missing evaluation question section.");
const rows = questions
  .split("\n")
  .filter((line) => /^\| \d+ \|/.test(line))
  .map((line) => line.split("|").map((field) => field.trim()));
if (rows.length < 30 || rows.some((row, i) => Number(row[1]) !== i + 1 || !row[2] || !row[3]))
  throw Error("Incomplete numbered evaluation questions or routes.");
if (process.argv.includes("--questions")) {
  if (process.argv.includes("--metadata")) console.log(await metadata());
  for (const row of rows) console.log(row[2]);
} else {
  const routes = (await text(process.stdin)).trim().split(/\r?\n/);
  if (routes.length !== rows.length)
    throw Error(`Expected ${rows.length} route decisions on stdin.`);
  let correct = 0;
  rows.forEach((row, index) => {
    const actual = routes[index]!.trim();
    if (!/^(?:[LDSTRKW]+|N)$/.test(actual)) throw Error(`Invalid route at question ${index + 1}`);
    const ok = row[3]!.split(" or ").includes(actual);
    if (ok) correct++;
    console.log(`${index + 1}: ${actual} ${ok ? "pass" : `fail (expected ${row[3]})`}`);
  });
  console.log(
    `Routing: ${correct}/${rows.length} (${((100 * correct) / rows.length).toFixed(1)}%)`,
  );
  if (correct / rows.length < 0.95) process.exitCode = 1;
}
