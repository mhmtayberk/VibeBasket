import os from "node:os";
import path from "node:path";
import type { IdeId, McpEntry, RuleEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills, applyRulesToInstructionFile } from "./agent-content";
import {
  mergeStandardMcpServers,
  readJsonFileOrDefault,
  writeJsonFileWithBackup,
} from "./mcp-utils";
import { getTargetCapabilities } from "./target-capabilities";
import type { IdeAdapter } from "./types";

export class GitHubCopilotAdapter implements IdeAdapter {
  private static readonly capabilities = getTargetCapabilities("github-copilot");
  readonly id: IdeId = "github-copilot";
  readonly displayName = "GitHub Copilot";
  readonly supportsMcp = GitHubCopilotAdapter.capabilities.supportsMcp;
  readonly supportsSkills = GitHubCopilotAdapter.capabilities.supportsSkills;
  readonly supportsRules = GitHubCopilotAdapter.capabilities.supportsRules;
  readonly supportedScopes: readonly Scope[] = GitHubCopilotAdapter.capabilities.supportedScopes;
  readonly ruleScopes: readonly Scope[] = GitHubCopilotAdapter.capabilities.ruleScopes ?? [];

  configPath(scope: Scope, projectRoot?: string): string {
    if (scope === "user") return path.join(os.homedir(), ".copilot", "mcp-config.json");
    if (!projectRoot) throw new Error("projectRoot required for project scope");
    return path.join(projectRoot, ".mcp.json");
  }

  private instructionsPath(projectRoot: string): string {
    return path.join(projectRoot, ".github", "copilot-instructions.md");
  }

  async readConfig(scope: Scope, projectRoot?: string): Promise<unknown> {
    return readJsonFileOrDefault(
      this.configPath(scope, projectRoot),
      { mcpServers: {} },
      scope === "project" ? projectRoot : undefined,
    );
  }

  applyMcps(
    config: unknown,
    mcps: McpEntry[],
    secrets: Record<string, string>,
    opts: { force: boolean },
  ): unknown {
    const current = (config as { mcpServers?: Record<string, unknown> }) || { mcpServers: {} };
    return {
      ...current,
      mcpServers: mergeStandardMcpServers(
        current.mcpServers as Parameters<typeof mergeStandardMcpServers>[0],
        mcps,
        secrets,
        opts,
      ),
    };
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".github", "skills")
        : path.join(os.homedir(), ".copilot", "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async applyRules(rules: RuleEntry[], scope: Scope, projectRoot?: string) {
    const root = requireProjectRoot(projectRoot);
    return applyRulesToInstructionFile(rules, this.instructionsPath(root), root);
  }

  async writeConfig(scope: Scope, config: unknown, projectRoot?: string): Promise<void> {
    await writeJsonFileWithBackup(
      this.configPath(scope, projectRoot),
      config,
      scope === "project" ? projectRoot : undefined,
    );
  }

  async diff(scope: Scope, pending: unknown, projectRoot?: string): Promise<string> {
    return JSON.stringify(pending, null, 2);
  }

  postInstallHint(): string {
    return "Restart the Copilot harness or reload VS Code so .mcp.json and project instructions are re-read.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
