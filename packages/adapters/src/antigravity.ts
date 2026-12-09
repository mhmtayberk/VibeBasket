import os from "node:os";
import path from "node:path";
import type { McpEntry, RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyPlainRules } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
import { mergeStandardMcpServers } from "./mcp-utils";

export class AntigravityAdapter extends BaseAdapter {
  readonly id = "antigravity" as const;
  readonly displayName = "Antigravity";

  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "project") {
      if (!projectRoot) throw new Error("projectRoot required for project scope");
      return path.join(projectRoot, ".agents", "mcp_config.json");
    }
    return path.join(os.homedir(), ".gemini", "config", "mcp_config.json");
  }

  override applyMcps(
    config: unknown,
    mcps: McpEntry[],
    secrets: Record<string, string>,
    opts: { force: boolean },
  ): unknown {
    const current = (config as { mcpServers?: Record<string, unknown> }) || { mcpServers: {} };
    const merged = mergeStandardMcpServers(
      current.mcpServers as Parameters<typeof mergeStandardMcpServers>[0],
      mcps,
      secrets,
      opts,
    );
    return {
      ...current,
      mcpServers: Object.fromEntries(
        Object.entries(merged).map(([id, server]) => {
          const { url, ...rest } = server;
          return [id, url ? { ...rest, serverUrl: url } : rest];
        }),
      ),
    };
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".agents", "skills")
        : path.join(os.homedir(), ".gemini", "antigravity-cli", "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const baseDir = path.join(requireProjectRoot(projectRoot), ".agents", "rules");
    return applyPlainRules(rules, baseDir, projectRoot);
  }

  postInstallHint(): string {
    return "Restart Antigravity or reload the conversation for MCP changes to take effect.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
