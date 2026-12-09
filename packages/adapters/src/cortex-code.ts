import os from "node:os";
import path from "node:path";
import type { Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
export class CortexCodeAdapter extends BaseAdapter {
  readonly id = "cortex-code" as const;
  readonly displayName = "Cortex Code";
  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project" && projectRoot)
      return path.join(projectRoot, ".snowflake", "cortex", "mcp.json");
    return path.join(os.homedir(), ".snowflake", "cortex", "mcp.json");
  }
  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const skillsDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".snowflake", "cortex", "skills")
        : path.join(os.homedir(), ".snowflake", "cortex", "skills");
    return applyAgentSkills(skills, skillsDir, scope === "project" ? projectRoot : undefined);
  }
  postInstallHint(): string {
    return "Restart Cortex Code or reload the terminal session.";
  }
}
