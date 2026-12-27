// Host builds: write config.js from environment variables. A local config.js is left alone.
import { existsSync, writeFileSync } from "node:fs";

const { SUPABASE_URL: supabaseUrl, SUPABASE_PUBLISHABLE_KEY: supabaseKey } = process.env;
if (supabaseUrl && supabaseKey) {
  writeFileSync("config.js", `window.RECIPE_CONFIG = ${JSON.stringify({ supabaseUrl, supabaseKey })};\n`);
} else if (!existsSync("config.js")) {
  throw new Error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, or create config.js");
}
