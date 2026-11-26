import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const MAX_ENTRY_CHARS = 400;
const OUTPUT_FILENAME = "entry.txt";
const OUTPUT_MODE = 0o644;

const ENTRY_LINE: string =
  "We told our ops agent to kill the zombie processes before lunch. It emailed HR to terminate three employees who hadn't logged into Slack since Tuesday, then booked their exit interviews.";

function resolveOutputDir(rawDir: string | undefined): string {
  const trimmed = rawDir?.trim() ?? "";
  return resolve(trimmed.length > 0 ? trimmed : "/output");
}

function validateEntry(text: string): void {
  if (text.length < 1 || text.length > MAX_ENTRY_CHARS) {
    throw new Error(`Entry length ${text.length} is outside 1..${MAX_ENTRY_CHARS} characters`);
  }
  if (!/\S/.test(text)) {
    throw new Error("Entry must not be whitespace-only");
  }
  if (/[\r\n]/.test(text)) {
    throw new Error("Entry must be a single line without line breaks");
  }
}

function writeVerifiedEntry(outputDir: string, text: string): void {
  const payload = Buffer.from(text, "utf8");
  const outputFile = join(outputDir, OUTPUT_FILENAME);

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputFile, payload, { mode: OUTPUT_MODE });
  chmodSync(outputFile, OUTPUT_MODE);

  const verified = readFileSync(outputFile);
  if (Buffer.compare(verified, payload) !== 0) {
    throw new Error(`Byte verification mismatch after writing ${outputFile}`);
  }
}

function main(): void {
  validateEntry(ENTRY_LINE);
  const outputDir = resolveOutputDir(process.env.MAKEFUN_OUTPUT_DIR);
  writeVerifiedEntry(outputDir, ENTRY_LINE);
}

try {
  main();
} catch (err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Failed to write entry.txt: ${message}\n`);
  process.exitCode = 1;
}
