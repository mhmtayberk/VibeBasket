import os from "node:os";
import path from "node:path";
import type { McpEntry, RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyRulesToInstructionFile } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
import { mergeStandardMcpServers } from "./mcp-utils";
import { getWindowsRoamingDir, getXdgConfigHome } from "./platform-paths";

interface ZedConfig {
  context_servers?: Record<
    string,
    {
      command?: string;
      args?: string[];
      env?: Record<string, string>;
      url?: string;
      type?: string;
    }
  >;
}

export class ZedAdapter extends BaseAdapter {
  readonly id = "zed" as const;
  readonly displayName = "Zed";

  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project") {
      if (!projectRoot) throw new Error("projectRoot required for project scope");
      return path.join(projectRoot, ".zed", "settings.json");
    }
    const platform = os.platform();
    if (platform === "darwin") return path.join(getXdgConfigHome(), "zed", "settings.json");
    if (platform === "win32") return path.join(getWindowsRoamingDir(), "Zed", "settings.json");
    return path.join(getXdgConfigHome(), "zed", "settings.json");
  }

  override applyMcps(
    config: unknown,
    mcps: McpEntry[],
    secrets: Record<string, string>,
    opts: { force: boolean },
  ): unknown {
    const current = (config as ZedConfig) || { context_servers: {} };
    return {
      ...current,
      context_servers: mergeStandardMcpServers(current.context_servers || {}, mcps, secrets, opts),
    };
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".agents", "skills")
        : path.join(os.homedir(), ".agents", "skills");

    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const file =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), "AGENTS.md")
        : path.join(getXdgConfigHome(), "zed", "AGENTS.md");
    return applyRulesToInstructionFile(rules, file, scope === "project" ? projectRoot : undefined);
  }

  postInstallHint(): string {
    return "Restart Zed for context server and skill changes to take effect.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
