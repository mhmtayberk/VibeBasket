import os from "node:os";
import path from "node:path";
import type { RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyRulesToInstructionFile } from "./agent-content";
import { BaseAdapter } from "./base-adapter";

export class GeminiCliAdapter extends BaseAdapter {
  readonly id = "gemini-cli" as const;
  readonly displayName = "Gemini CLI";

  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project") {
      if (!projectRoot) throw new Error("projectRoot required for project scope");
      return path.join(projectRoot, ".gemini", "settings.json");
    }

    return path.join(os.homedir(), ".gemini", "settings.json");
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".gemini", "skills")
        : path.join(os.homedir(), ".gemini", "skills");

    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const file =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), "GEMINI.md")
        : path.join(os.homedir(), ".gemini", "GEMINI.md");
    return applyRulesToInstructionFile(rules, file, scope === "project" ? projectRoot : undefined);
  }

  postInstallHint(): string {
    return "Restart Gemini CLI or reload the session for MCP and skill changes to take effect.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
