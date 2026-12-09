import os from "node:os";
import path from "node:path";
import type { McpEntry, Scope, SkillEntry } from "../../core/src/manifest.js";
import { applyAgentSkills } from "./agent-content";
import { BaseAdapter } from "./base-adapter";
import { resolveSecretInterpolations } from "./mcp-utils";

interface AnteConfig {
  mcpServers?: Record<string, Record<string, unknown>>;
  [key: string]: unknown;
}

export function resolveAnteHomeDir(): string {
  return process.env.ANTE_HOME?.trim() || path.join(os.homedir(), ".ante");
}

export class AnteAdapter extends BaseAdapter {
  readonly id = "ante" as const;
  readonly displayName = "Ante";

  private homeDir(): string {
    return resolveAnteHomeDir();
  }

  configPath(scope: Scope = "user", projectRoot?: string): string {
    if (scope === "project") return path.join(requireProjectRoot(projectRoot), ".mcp.json");
    return path.join(this.homeDir(), "mcp.json");
  }

  async applySkills(skills: SkillEntry[], scope: Scope, projectRoot?: string) {
    const baseDir =
      scope === "project"
        ? path.join(requireProjectRoot(projectRoot), ".ante", "skills")
        : path.join(this.homeDir(), "skills");
    return applyAgentSkills(skills, baseDir, scope === "project" ? projectRoot : undefined);
  }

  override applyMcps(
    config: unknown,
    mcps: McpEntry[],
    secrets: Record<string, string>,
    opts: { force: boolean },
  ): unknown {
    const current = (config as AnteConfig) || { mcpServers: {} };
    const next = { ...(current.mcpServers || {}) };

    for (const mcp of mcps) {
      if (next[mcp.id] && !opts.force) continue;
      if (mcp.runtime === "remote") {
        const headers = resolveSecretInterpolations(mcp.headers ?? {}, secrets);
        next[mcp.id] = {
          ...(mcp.url ? { url: mcp.url } : {}),
          ...(Object.keys(headers).length > 0 ? { headers } : {}),
        };
      } else {
        const env = resolveSecretInterpolations(mcp.env, secrets);
        next[mcp.id] = {
          command: mcp.command || mcp.runtime,
          args: mcp.args,
          ...(Object.keys(env).length > 0 ? { env } : {}),
        };
      }
    }

    return { ...current, mcpServers: next } satisfies AnteConfig;
  }

  postInstallHint(): string {
    return "Restart Ante or start a new session so MCP tools are discovered.";
  }
}

function requireProjectRoot(projectRoot?: string): string {
  if (!projectRoot) throw new Error("projectRoot required for project scope");
  return projectRoot;
}
