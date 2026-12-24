import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

// No secrets in shell history, browser storage, CLI arguments or terminal output.
async function configure() {
  if (!stdin.isTTY || !stdout.isTTY)
    throw Error("Open a local interactive terminal to run this command.");
  const file = new URL("../.env.local", import.meta.url);
  const current = await readFile(file, "utf8").catch((e) => {
    if (e.code !== "ENOENT") throw e;
    return "";
  });
  const env = parseEnv(current);
  if (env.GEMINI_API_KEY?.trim() || env.GOOGLE_API_KEY?.trim()) {
    console.log(
      "A key is already present in .env.local. To rotate it, edit that file privately and restart Next.js.",
    );
    return;
  }
  const silent = new Writable({
    write(_data, _type, done) {
      done();
    },
  });
  const rl = createInterface({
    input: stdin,
    output: silent,
    terminal: true,
    historySize: 0,
  });
  stdout.write("Paste your Gemini API key, then press Enter (input hidden): ");
  let key;
  try {
    key = (await rl.question("")).trim();
  } finally {
    rl.close();
    stdout.write("\n");
  }
  if (!/^[A-Za-z0-9_-]{20,256}$/.test(key)) {
    throw Error("No valid key entered. No changes made.");
  }
  if (
    (await readFile(file, "utf8").catch((e) => {
      if (e.code !== "ENOENT") throw e;
      return "";
    })) !== current
  )
    throw Error("The configuration changed. Try again.");
  const entry = "GEMINI_API_KEY=" + key;
  const blank =
    /^[ \t]*(?:export[ \t]+)?GEMINI_API_KEY[ \t]*=[ \t]*(?:""|'')?[ \t]*(?:#.*)?$/m;
  if (env.GEMINI_API_KEY !== undefined && !blank.test(current))
    throw Error("Check the existing key entry in .env.local.");
  const next = blank.test(current)
    ? current.replace(blank, entry)
    : current + (current && !current.endsWith("\n") ? "\n" : "") + entry + "\n";
  await writeFile(file, next, { mode: 0o600 });
  console.log(
    "Saved locally. Restart Next.js to use the key. Vercel uses separate project environment variables.",
  );
}
configure().catch((err) => {
  console.error(
    err.code
      ? "Could not write the local configuration. Check file permissions."
      : err.message,
  );
  process.exitCode = 1;
});
