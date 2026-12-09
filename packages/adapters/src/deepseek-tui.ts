import os from "node:os";
import path from "node:path";
import type { Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class DeepSeekTuiAdapter extends BaseAdapter {
  readonly id = "deepseek-tui" as const;
  readonly displayName = "DeepSeek-TUI (Community)";
  configPath(): string {
    return path.join(os.homedir(), ".deepseek", "mcp.json");
  }
  async applySkills(skills: SkillEntry[], _scope: Scope) {
    return applyAgentSkills(skills, path.join(os.homedir(), ".deepseek", "skills"));
  }
  postInstallHint(): string {
    return "Restart DeepSeek-TUI or start a fresh session so updated MCP servers are loaded.";
  }
}
