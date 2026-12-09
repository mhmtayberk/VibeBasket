import os from "node:os";
import path from "node:path";
import type { RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyPlainRules } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class ClineCliAdapter extends BaseAdapter {
  readonly id = "cline-cli" as const;
  readonly displayName = "Cline CLI";
  configPath(): string {
    return path.join(os.homedir(), ".cline", "data", "settings", "cline_mcp_settings.json");
  }
  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".cline", "skills")
        : path.join(os.homedir(), ".cline", "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }
  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".cline", "rules")
        : path.join(os.homedir(), ".cline", "rules");
    return applyPlainRules(rules, baseDir, scope === "project" ? projectRoot : undefined);
  }
  postInstallHint(): string {
    return "Restart Cline CLI or open a new session so the MCP config is reloaded.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
