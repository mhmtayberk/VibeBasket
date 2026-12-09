import os from "node:os";
import path from "node:path";
import type { Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class IBMBobAdapter extends BaseAdapter {
  readonly id = "ibm-bob" as const;
  readonly displayName = "IBM Bob";
  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project" && projectRoot) return path.join(projectRoot, ".bob", "mcp.json");
    return path.join(os.homedir(), ".bob", "settings", "mcp.json");
  }
  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const skillsDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".bob", "skills")
        : path.join(os.homedir(), ".bob", "skills");
    return applyAgentSkills(skills, skillsDir, scope === "project" ? projectRoot : undefined);
  }
  postInstallHint(): string {
    return "Restart IBM Bob or reload the window for MCP changes to take effect.";
  }
}
