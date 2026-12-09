import os from "node:os";
import path from "node:path";
import type { RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyPlainRules } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class JunieAdapter extends BaseAdapter {
  readonly id = "junie" as const;
  readonly displayName = "JetBrains Junie";
  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project") {
      if (!projectRoot) throw new Error("projectRoot required for project scope");
      return path.join(projectRoot, ".junie", "mcp", "mcp.json");
    }
    return path.join(os.homedir(), ".junie", "mcp", "mcp.json");
  }
  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".junie", "skills")
        : path.join(os.homedir(), ".junie", "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }
  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".junie", "rules")
        : path.join(os.homedir(), ".junie", "rules");
    return applyPlainRules(rules, baseDir, scope === "project" ? projectRoot : undefined);
  }
  postInstallHint(): string {
    return "Restart Junie CLI or reopen the MCP configuration screen to verify activation.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
