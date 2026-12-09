import os from "node:os";
import path from "node:path";
import type { Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class CodeBuddyAdapter extends BaseAdapter {
  readonly id = "codebuddy" as const;
  readonly displayName = "CodeBuddy";
  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project" && projectRoot) return path.join(projectRoot, ".mcp.json");
    return path.join(os.homedir(), ".codebuddy", ".mcp.json");
  }
  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const skillsDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".codebuddy", "skills")
        : path.join(os.homedir(), ".codebuddy", "skills");
    return applyAgentSkills(skills, skillsDir, scope === "project" ? projectRoot : undefined);
  }
  postInstallHint(): string {
    return "Restart CodeBuddy or reload the window for MCP changes to take effect.";
  }
}
