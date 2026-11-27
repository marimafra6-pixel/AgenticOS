import path from "node:path";
import fs from "node:fs";

const dataDir = path.resolve(process.env.DATA_DIR || "./data");
fs.mkdirSync(dataDir, { recursive: true });

export const config = {
  port: Number(process.env.PORT || 4340),
  host: process.env.HOST || "0.0.0.0",
  dataDir,
  model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
  hasClaudeKey: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
  chromiumPath: process.env.CHROMIUM_PATH || undefined,
  higgsfield: {
    key: process.env.HIGGSFIELD_API_KEY || "",
    secret: process.env.HIGGSFIELD_API_SECRET || "",
  },
  webDist: path.resolve("web/dist"),
};
