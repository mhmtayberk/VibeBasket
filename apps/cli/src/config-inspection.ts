import os from "node:os";
import path from "node:path";
import { resolveAnteHomeDir } from "../../../packages/adapters/src/ante.js";
import { resolveAutohandHomeDir } from "../../../packages/adapters/src/autohand.js";
import { resolveCrushSkillDir } from "../../../packages/adapters/src/crush.js";
import { resolveOmpAgentDir } from "../../../packages/adapters/src/omp.js";
import { resolveQoderConfigDir } from "../../../packages/adapters/src/qoder.js";
import type { IdeId, RuleEntry, Scope, SkillEntry } from "../../../packages/core/src/manifest.js";

function getXdgConfigHome() {
  return process.env.XDG_CONFIG_HOME?.trim() || path.join(os.homedir(), ".config");
}

function getRooCodeGlobalBaseDir() {
  return path.join(os.homedir(), ".roo");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function getObjectKeyRecord(
  config: Record<string, unknown>,
  key: string,
): Record<string, unknown> | null {
  const value = config[key];
  return asRecord(value);
}

export function extractConfiguredMcpIds(config: unknown): string[] {
  if (typeof config === "string") {
    return Array.from(config.matchAll(/^# >>> VIBEBASKET MCP START: (.+?) <<<$/gm), (match) =>
      match[1]?.trim(),
    ).filter((id): id is string => Boolean(id));
  }

  const record = asRecord(config);
  if (!record) return [];

  const mcpServersValue = record.mcpServers;
  if (Array.isArray(mcpServersValue)) {
    return mcpServersValue
      .map((entry) => asRecord(entry))
      .flatMap((entry) => {
        const name = entry?.name;
        return typeof name === "string" && name.trim() ? [name] : [];
      });
  }

  const mcp = getObjectKeyRecord(record, "mcp");
  if (Array.isArray(mcp?.servers)) {
    return mcp.servers
      .map((entry) => asRecord(entry)?.name)
      .filter((name): name is string => typeof name === "string" && Boolean(name.trim()));
  }

  const nestedMcpServers = mcp ? asRecord(mcp.servers) : null;
  if (nestedMcpServers) {
    const ids = Object.keys(nestedMcpServers);
    if (ids.length > 0) return ids;
  }

  const directMcpEntries = mcp
    ? Object.fromEntries(
        Object.entries(mcp).filter(
          ([key, value]) => key !== "servers" && key !== "enabled" && asRecord(value),
        ),
      )
    : null;

  const candidates = [
    getObjectKeyRecord(record, "mcpServers"),
    getObjectKeyRecord(record, "servers"),
    directMcpEntries,
    getObjectKeyRecord(record, "mcp_servers"),
    getObjectKeyRecord(record, "mcp.servers"),
    getObjectKeyRecord(record, "context_servers"),
    getObjectKeyRecord(record, "extensions"),
  ].filter(Boolean) as Array<Record<string, unknown>>;

  for (const candidate of candidates) {
    const ids = Object.keys(candidate);
    if (ids.length > 0) {
      return ids;
    }
  }

  return [];
}

export interface FileVerificationTarget {
  path: string;
  kind: "directory" | "file" | "marker-file";
  markerIds?: string[];
}

export interface InventoryTarget {
  path: string;
  kind: "directory" | "marker-file";
  fileExtension?: string;
}

export function resolveSkillVerificationTargets(
  targetId: IdeId,
  scope: Scope,
  projectRoot?: string,
  skills: SkillEntry[] = [],
): FileVerificationTarget[] {
  if (skills.length === 0) return [];
  const home = os.homedir();

  switch (targetId) {
    case "claude-code": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".claude", "skills")
          : path.join(home, ".claude", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "continue": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".continue", "skills")
          : path.join(home, ".continue", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "cortex-code": {
      if (scope !== "project" || !projectRoot) return [];
      const baseDir = path.join(projectRoot, ".snowflake", "cortex", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "ibm-bob": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".bob", "skills")
          : path.join(home, ".bob", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "codebuddy": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".codebuddy", "skills")
          : path.join(home, ".codebuddy", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "antigravity": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".agents", "skills")
          : path.join(home, ".gemini", "antigravity-cli", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "cline-cli": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".cline", "skills")
          : path.join(home, ".cline", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "codex": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".agents", "skills")
          : path.join(home, ".agents", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "deepseek-tui":
      return scope === "user"
        ? skills.map((skill) => ({
            path: path.join(home, ".deepseek", "skills", skill.id, "SKILL.md"),
            kind: "file" as const,
          }))
        : [];
    case "cursor": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".cursor", "skills")
          : path.join(home, ".cursor", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "gemini-cli": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".gemini", "skills")
          : path.join(home, ".gemini", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "kiro": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".kiro", "skills")
          : path.join(home, ".kiro", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "junie": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".junie", "skills")
          : path.join(home, ".junie", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "windsurf": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".windsurf", "skills")
          : path.join(home, ".codeium", "windsurf", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "zed": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".agents", "skills")
          : path.join(home, ".agents", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "roocode":
      return skills.map((skill) => ({
        path:
          scope === "project" && projectRoot
            ? path.join(projectRoot, ".roo", "skills", skill.id, "SKILL.md")
            : path.join(getRooCodeGlobalBaseDir(), "skills", skill.id, "SKILL.md"),
        kind: "file",
      }));
    case "opencode": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".opencode", "skills")
          : path.join(getXdgConfigHome(), "opencode", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "ante": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".ante", "skills")
          : path.join(resolveAnteHomeDir(), "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "trae": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".trae", "skills")
          : path.join(home, ".trae", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "qoder": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".qoder", "skills")
          : path.join(resolveQoderConfigDir(), "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "omp": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".omp", "skills")
          : path.join(resolveOmpAgentDir(), "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "autohand": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".autohand", "skills")
          : path.join(resolveAutohandHomeDir(), "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "crush": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".crush", "skills")
          : resolveCrushSkillDir();
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "hermes":
      return scope === "user"
        ? skills.map((skill) => ({
            path: path.join(home, ".hermes", "skills", skill.id, "SKILL.md"),
            kind: "file" as const,
          }))
        : [];
    case "openclaw": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".agents", "skills")
          : path.join(home, ".openclaw", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "void":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".voidrules"),
              kind: "marker-file",
              markerIds: skills.map((skill) => skill.id),
            },
            {
              path: path.join(projectRoot, ".clinerules"),
              kind: "marker-file",
              markerIds: skills.map((skill) => skill.id),
            },
          ]
        : [];
    case "github-copilot": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".github", "skills")
          : path.join(home, ".copilot", "skills");
      return skills.map((skill) => ({
        path: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "file",
      }));
    }
    case "aider":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".aiderinstructions.md"),
              kind: "marker-file",
              markerIds: skills.map((skill) => skill.id),
            },
          ]
        : [];
    default:
      return [];
  }
}

export function resolveRuleVerificationTargets(
  targetId: IdeId,
  scope: Scope,
  projectRoot?: string,
  rules: RuleEntry[] = [],
): FileVerificationTarget[] {
  if (rules.length === 0) return [];
  const home = os.homedir();

  switch (targetId) {
    case "cursor": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".cursor", "rules")
          : path.join(home, ".cursor", "rules");
      return rules.map((rule) => ({
        path: path.join(baseDir, `${rule.id}.mdc`),
        kind: "file",
      }));
    }
    case "antigravity":
      return scope === "project" && projectRoot
        ? rules.map((rule) => ({
            path: path.join(projectRoot, ".agents", "rules", `${rule.id}.md`),
            kind: "file" as const,
          }))
        : [];
    case "cline-cli": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".cline", "rules")
          : path.join(home, ".cline", "rules");
      return rules.map((rule) => ({
        path: path.join(baseDir, `${rule.id}.md`),
        kind: "file",
      }));
    }
    case "codex":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(home, ".codex", "AGENTS.md"),
          kind: "marker-file",
          markerIds: rules.map((rule) => rule.id),
        },
      ];
    case "continue":
      return scope === "project" && projectRoot
        ? rules.map((rule) => ({
            path: path.join(projectRoot, ".continue", "rules", `${rule.id}.md`),
            kind: "file" as const,
          }))
        : [];
    case "gemini-cli":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "GEMINI.md")
              : path.join(home, ".gemini", "GEMINI.md"),
          kind: "marker-file",
          markerIds: rules.map((rule) => rule.id),
        },
      ];
    case "junie": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".junie", "rules")
          : path.join(home, ".junie", "rules");
      return rules.map((rule) => ({
        path: path.join(baseDir, `${rule.id}.md`),
        kind: "file",
      }));
    }
    case "kiro": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".kiro", "steering")
          : path.join(home, ".kiro", "steering");
      return rules.map((rule) => ({
        path: path.join(baseDir, `${rule.id}.md`),
        kind: "file",
      }));
    }
    case "windsurf":
      return scope === "project" && projectRoot
        ? rules.map((rule) => ({
            path: path.join(projectRoot, ".devin", "rules", `${rule.id}.md`),
            kind: "file",
          }))
        : [
            {
              path: path.join(home, ".codeium", "windsurf", "memories", "global_rules.md"),
              kind: "marker-file",
              markerIds: rules.map((rule) => rule.id),
            },
          ];
    case "roocode":
      return rules.map((rule) => ({
        path:
          scope === "project" && projectRoot
            ? path.join(projectRoot, ".roo", "rules", `${rule.id}.md`)
            : path.join(getRooCodeGlobalBaseDir(), "rules", `${rule.id}.md`),
        kind: "file",
      }));
    case "opencode":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(getXdgConfigHome(), "opencode", "AGENTS.md"),
          kind: "marker-file",
          markerIds: rules.map((rule) => rule.id),
        },
      ];
    case "trae":
      return scope === "project" && projectRoot
        ? rules.map((rule) => ({
            path: path.join(projectRoot, ".trae", "rules", `${rule.id}.md`),
            kind: "file",
          }))
        : [];
    case "qoder":
      return scope === "project" && projectRoot
        ? rules.map((rule) => ({
            path: path.join(projectRoot, ".qoder", "rules", `${rule.id}.md`),
            kind: "file",
          }))
        : [];
    case "omp": {
      const baseDir =
        scope === "project" && projectRoot
          ? path.join(projectRoot, ".omp", "rules")
          : path.join(resolveOmpAgentDir(), "rules");
      return rules.map((rule) => ({
        path: path.join(baseDir, `${rule.id}.md`),
        kind: "file",
      }));
    }
    case "void":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".voidrules"),
              kind: "marker-file",
              markerIds: rules.map((rule) => rule.id),
            },
            {
              path: path.join(projectRoot, ".clinerules"),
              kind: "marker-file",
              markerIds: rules.map((rule) => rule.id),
            },
          ]
        : [];
    case "github-copilot":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".github", "copilot-instructions.md"),
              kind: "marker-file",
              markerIds: rules.map((rule) => rule.id),
            },
          ]
        : [];
    case "zed":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(getXdgConfigHome(), "zed", "AGENTS.md"),
          kind: "marker-file",
          markerIds: rules.map((rule) => rule.id),
        },
      ];
    case "aider":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".aiderinstructions.md"),
              kind: "marker-file",
              markerIds: rules.map((rule) => rule.id),
            },
          ]
        : [];
    default:
      return [];
  }
}

export function resolveSkillInventoryTargets(
  targetId: IdeId,
  scope: Scope,
  projectRoot?: string,
): InventoryTarget[] {
  const home = os.homedir();

  switch (targetId) {
    case "claude-code":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".claude", "skills")
              : path.join(home, ".claude", "skills"),
          kind: "directory",
        },
      ];
    case "continue":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".continue", "skills")
              : path.join(home, ".continue", "skills"),
          kind: "directory",
        },
      ];
    case "cortex-code":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".snowflake", "cortex", "skills"),
              kind: "directory",
            },
          ]
        : [];
    case "ibm-bob":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".bob", "skills")
              : path.join(home, ".bob", "skills"),
          kind: "directory",
        },
      ];
    case "codebuddy":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".codebuddy", "skills")
              : path.join(home, ".codebuddy", "skills"),
          kind: "directory",
        },
      ];
    case "antigravity":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".agents", "skills")
              : path.join(home, ".gemini", "antigravity-cli", "skills"),
          kind: "directory",
        },
      ];
    case "cline-cli":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".cline", "skills")
              : path.join(home, ".cline", "skills"),
          kind: "directory",
        },
      ];
    case "codex":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".agents", "skills")
              : path.join(home, ".agents", "skills"),
          kind: "directory",
        },
      ];
    case "deepseek-tui":
      return scope === "user"
        ? [{ path: path.join(home, ".deepseek", "skills"), kind: "directory" }]
        : [];
    case "cursor":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".cursor", "skills")
              : path.join(home, ".cursor", "skills"),
          kind: "directory",
        },
      ];
    case "gemini-cli":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".gemini", "skills")
              : path.join(home, ".gemini", "skills"),
          kind: "directory",
        },
      ];
    case "kiro":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".kiro", "skills")
              : path.join(home, ".kiro", "skills"),
          kind: "directory",
        },
      ];
    case "junie":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".junie", "skills")
              : path.join(home, ".junie", "skills"),
          kind: "directory",
        },
      ];
    case "windsurf":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".windsurf", "skills")
              : path.join(home, ".codeium", "windsurf", "skills"),
          kind: "directory",
        },
      ];
    case "zed":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".agents", "skills")
              : path.join(home, ".agents", "skills"),
          kind: "directory",
        },
      ];
    case "roocode":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".roo", "skills")
              : path.join(getRooCodeGlobalBaseDir(), "skills"),
          kind: "directory",
        },
      ];
    case "opencode":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".opencode", "skills")
              : path.join(getXdgConfigHome(), "opencode", "skills"),
          kind: "directory",
        },
      ];
    case "ante":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".ante", "skills")
              : path.join(resolveAnteHomeDir(), "skills"),
          kind: "directory",
        },
      ];
    case "trae":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".trae", "skills")
              : path.join(home, ".trae", "skills"),
          kind: "directory",
        },
      ];
    case "qoder":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".qoder", "skills")
              : path.join(resolveQoderConfigDir(), "skills"),
          kind: "directory",
        },
      ];
    case "omp":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".omp", "skills")
              : path.join(resolveOmpAgentDir(), "skills"),
          kind: "directory",
        },
      ];
    case "autohand":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".autohand", "skills")
              : path.join(resolveAutohandHomeDir(), "skills"),
          kind: "directory",
        },
      ];
    case "crush":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".crush", "skills")
              : resolveCrushSkillDir(),
          kind: "directory",
        },
      ];
    case "hermes":
      return scope === "user"
        ? [{ path: path.join(home, ".hermes", "skills"), kind: "directory" }]
        : [];
    case "openclaw":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".agents", "skills")
              : path.join(home, ".openclaw", "skills"),
          kind: "directory",
        },
      ];
    case "void":
      return projectRoot
        ? [
            { path: path.join(projectRoot, ".voidrules"), kind: "marker-file" },
            { path: path.join(projectRoot, ".clinerules"), kind: "marker-file" },
          ]
        : [];
    case "github-copilot":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".github", "skills")
              : path.join(home, ".copilot", "skills"),
          kind: "directory",
        },
      ];
    case "aider":
      return projectRoot
        ? [{ path: path.join(projectRoot, ".aiderinstructions.md"), kind: "marker-file" }]
        : [];
    default:
      return [];
  }
}

export function resolveRuleInventoryTargets(
  targetId: IdeId,
  scope: Scope,
  projectRoot?: string,
): InventoryTarget[] {
  const home = os.homedir();

  switch (targetId) {
    case "cursor":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".cursor", "rules")
              : path.join(home, ".cursor", "rules"),
          kind: "directory",
          fileExtension: ".mdc",
        },
      ];
    case "antigravity":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".agents", "rules"),
              kind: "directory",
              fileExtension: ".md",
            },
          ]
        : [];
    case "cline-cli":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".cline", "rules")
              : path.join(home, ".cline", "rules"),
          kind: "directory",
          fileExtension: ".md",
        },
      ];
    case "codex":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(home, ".codex", "AGENTS.md"),
          kind: "marker-file",
        },
      ];
    case "continue":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".continue", "rules"),
              kind: "directory",
              fileExtension: ".md",
            },
          ]
        : [];
    case "gemini-cli":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "GEMINI.md")
              : path.join(home, ".gemini", "GEMINI.md"),
          kind: "marker-file",
        },
      ];
    case "junie":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".junie", "rules")
              : path.join(home, ".junie", "rules"),
          kind: "directory",
          fileExtension: ".md",
        },
      ];
    case "kiro":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".kiro", "steering")
              : path.join(home, ".kiro", "steering"),
          kind: "directory",
          fileExtension: ".md",
        },
      ];
    case "windsurf":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".windsurf", "rules"),
              kind: "directory",
              fileExtension: ".md",
            },
          ]
        : [
            {
              path: path.join(home, ".codeium", "windsurf", "memories", "global_rules.md"),
              kind: "marker-file",
            },
          ];
    case "roocode":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".roo", "rules")
              : path.join(getRooCodeGlobalBaseDir(), "rules"),
          kind: "directory",
          fileExtension: ".md",
        },
      ];
    case "opencode":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(getXdgConfigHome(), "opencode", "AGENTS.md"),
          kind: "marker-file",
        },
      ];
    case "trae":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".trae", "rules"),
              kind: "directory",
              fileExtension: ".md",
            },
          ]
        : [];
    case "qoder":
      return scope === "project" && projectRoot
        ? [
            {
              path: path.join(projectRoot, ".qoder", "rules"),
              kind: "directory",
              fileExtension: ".md",
            },
          ]
        : [];
    case "omp":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, ".omp", "rules")
              : path.join(resolveOmpAgentDir(), "rules"),
          kind: "directory",
          fileExtension: ".md",
        },
      ];
    case "void":
      return projectRoot
        ? [
            { path: path.join(projectRoot, ".voidrules"), kind: "marker-file" },
            { path: path.join(projectRoot, ".clinerules"), kind: "marker-file" },
          ]
        : [];
    case "github-copilot":
      return projectRoot
        ? [
            {
              path: path.join(projectRoot, ".github", "copilot-instructions.md"),
              kind: "marker-file",
            },
          ]
        : [];
    case "zed":
      return [
        {
          path:
            scope === "project" && projectRoot
              ? path.join(projectRoot, "AGENTS.md")
              : path.join(getXdgConfigHome(), "zed", "AGENTS.md"),
          kind: "marker-file",
        },
      ];
    case "aider":
      return projectRoot
        ? [{ path: path.join(projectRoot, ".aiderinstructions.md"), kind: "marker-file" }]
        : [];
    default:
      return [];
  }
}
