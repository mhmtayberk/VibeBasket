import os from "node:os";
import path from "node:path";
import type { RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyPlainRules } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class KiroAdapter extends BaseAdapter {
  readonly id = "kiro" as const;
  readonly displayName = "Kiro";
  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project") {
      if (!projectRoot) throw new Error("projectRoot required for project scope");
      return path.join(projectRoot, ".kiro", "settings", "mcp.json");
    }
    return path.join(os.homedir(), ".kiro", "settings", "mcp.json");
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".kiro", "skills")
        : path.join(os.homedir(), ".kiro", "skills");

    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".kiro", "steering")
        : path.join(os.homedir(), ".kiro", "steering");
    return applyPlainRules(rules, baseDir, scope === "project" ? projectRoot : undefined);
  }

  postInstallHint(): string {
    return "Restart Kiro or reload MCP settings and skills before the next task.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
