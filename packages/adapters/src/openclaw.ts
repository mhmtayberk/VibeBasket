import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { IdeId, McpEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { hasErrorCode, mergeStandardMcpServers } from "./mcp-utils";
import { getTargetCapabilities } from "./target-capabilities";
import type { IdeAdapter } from "./types";

export interface OpenClawMcpConfig {
  mcp?: {
    servers?: Record<string, { command?: string; args?: string[]; env?: Record<string, string> }>;
    [key: string]: unknown;
  };
  "mcp.servers"?: Record<
    string,
    { command?: string; args?: string[]; env?: Record<string, string> }
  >;
  [key: string]: unknown;
}

export class OpenClawAdapter implements IdeAdapter {
  private static readonly capabilities = getTargetCapabilities("openclaw");
  readonly id: IdeId = "openclaw";
  readonly displayName = "OpenClaw";
  readonly supportsMcp = OpenClawAdapter.capabilities.supportsMcp;
  readonly supportsSkills = OpenClawAdapter.capabilities.supportsSkills;
  readonly supportsRules = OpenClawAdapter.capabilities.supportsRules;
  readonly supportedScopes: readonly Scope[] = OpenClawAdapter.capabilities.supportedScopes;
  readonly mcpScopes: readonly Scope[] = OpenClawAdapter.capabilities.mcpScopes ?? [];
  readonly skillScopes: readonly Scope[] = OpenClawAdapter.capabilities.skillScopes ?? [];

  configPath(scope: Scope, projectRoot?: string): string {
    // OpenClaw user configuration is typically ~/.openclaw/openclaw.json
    return path.join(os.homedir(), ".openclaw", "openclaw.json");
  }

  async readConfig(scope: Scope, projectRoot?: string): Promise<unknown> {
    const file = this.configPath(scope, projectRoot);
    try {
      const content = await fs.readFile(file, "utf8");
      return JSON.parse(content);
    } catch (error: unknown) {
      if (hasErrorCode(error, "ENOENT")) {
        return { mcp: { servers: {} } };
      }
      throw error;
    }
  }

  applyMcps(
    config: unknown,
    mcps: McpEntry[],
    secrets: Record<string, string>,
    opts: { force: boolean },
  ): unknown {
    const current = (config as OpenClawMcpConfig) || { mcp: { servers: {} } };
    const { "mcp.servers": legacyServers, ...withoutLegacyKey } = current;
    const standardServers = current.mcp?.servers || legacyServers || {};
    const mergedMcp = mergeStandardMcpServers(standardServers, mcps, secrets, opts);
    return {
      ...withoutLegacyKey,
      mcp: { ...(current.mcp || {}), servers: mergedMcp },
    };
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project" && projectRoot
        ? path.join(projectRoot, ".agents", "skills")
        : path.join(os.homedir(), ".openclaw", "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  async writeConfig(scope: Scope, config: unknown, projectRoot?: string): Promise<void> {
    const file = this.configPath(scope, projectRoot);
    const dir = path.dirname(file);
    await fs.mkdir(dir, { recursive: true });

    try {
      const content = await fs.readFile(file, "utf8");
      await fs.writeFile(`${file}.bak.${Date.now()}`, content, "utf8");
    } catch (error: unknown) {
      if (!hasErrorCode(error, "ENOENT")) throw error;
    }

    await fs.writeFile(file, JSON.stringify(config, null, 2), "utf8");
  }

  async diff(scope: Scope, pending: unknown, projectRoot?: string): Promise<string> {
    const current = await this.readConfig(scope, projectRoot);
    return JSON.stringify(pending, null, 2);
  }

  postInstallHint(): string {
    return "Restart OpenClaw for config updates to take effect.";
  }
}
