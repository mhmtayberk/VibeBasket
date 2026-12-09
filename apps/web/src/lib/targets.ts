import {
  SUPPORTED_TARGET_IDS as ADAPTER_SUPPORTED_TARGET_IDS,
  TARGET_CAPABILITIES,
  targetSupportsFeatureScope,
} from "@vibebasket/adapters/target-capabilities";
import type { IdeAdapterCapabilities } from "@vibebasket/adapters/types";
import type { IdeId, Scope } from "@vibebasket/core";

export type TargetStatus = "supported" | "coming-soon";

export interface TargetOption {
  id: IdeId;
  label: string;
  status: TargetStatus;
  kind: "editor" | "terminal";
  note: string;
  vendor?: string;
  capabilities: IdeAdapterCapabilities;
}

interface TargetOptionSeed {
  id: IdeId;
  label: string;
  status?: TargetStatus;
  kind: "editor" | "terminal";
  note: string;
  vendor?: string;
}

const UNSORTED_TARGET_OPTIONS: TargetOptionSeed[] = [
  {
    id: "cursor",
    label: "Cursor",
    status: "supported",
    kind: "editor",
    note: "Backed by native Cursor MCP config plus documented skills and rules directories.",
    vendor: "Cursor",
  },
  {
    id: "windsurf",
    label: "Windsurf",
    status: "supported",
    kind: "editor",
    note: "Backed by Windsurf MCP config plus documented skills and rules surfaces.",
    vendor: "Windsurf",
  },
  {
    id: "vscode",
    label: "Visual Studio Code",
    status: "supported",
    kind: "editor",
    note: "Backed by native VS Code user and workspace MCP configuration.",
    vendor: "Microsoft",
  },
  {
    id: "antigravity",
    label: "Antigravity",
    status: "supported",
    kind: "editor",
    note: "Backed by Antigravity's native MCP config plus .agents skills and project rules.",
    vendor: "Google",
  },
  {
    id: "claude-code",
    label: "Claude Code",
    status: "supported",
    kind: "terminal",
    note: "Backed by Claude Code MCP configuration files.",
    vendor: "Anthropic",
  },
  {
    id: "zed",
    label: "Zed",
    status: "supported",
    kind: "editor",
    note: "Backed by Zed context server settings, .agents/skills, and AGENTS.md instructions.",
    vendor: "Zed Industries",
  },
  {
    id: "codex",
    label: "Codex CLI",
    status: "supported",
    kind: "terminal",
    note: "Backed by Codex MCP config, native Agent Skills directories, and AGENTS.md instructions.",
    vendor: "OpenAI",
  },
  {
    id: "deepseek-tui",
    label: "DeepSeek-TUI (Community)",
    status: "supported",
    kind: "terminal",
    note: "Community harness backed by ~/.deepseek/mcp.json and ~/.deepseek/skills.",
    vendor: "DeepSeek-TUI community",
  },
  {
    id: "gemini-cli",
    label: "Gemini CLI",
    status: "supported",
    kind: "terminal",
    note: "Backed by Gemini CLI MCP settings, .gemini/skills, and GEMINI.md instructions.",
    vendor: "Google",
  },
  {
    id: "junie",
    label: "JetBrains Junie",
    status: "supported",
    kind: "editor",
    note: "Backed by Junie MCP configuration plus native skills and rules directories.",
    vendor: "JetBrains",
  },
  {
    id: "kiro",
    label: "Kiro",
    status: "supported",
    kind: "editor",
    note: "Backed by Kiro MCP configuration, .kiro/skills, and steering rules.",
    vendor: "Kiro",
  },
  {
    id: "cline-cli",
    label: "Cline CLI",
    status: "supported",
    kind: "terminal",
    note: "Backed by the Cline CLI MCP settings file plus native skills and rules directories.",
    vendor: "Cline",
  },
  {
    id: "continue",
    label: "Continue",
    status: "supported",
    kind: "editor",
    note: "Backed by Continue config.yaml plus native .continue skills and rules directories.",
    vendor: "Continue",
  },
  {
    id: "roocode",
    label: "Roo Code",
    status: "supported",
    kind: "editor",
    note: "Backed by .roo/mcp.json, Roo global mcp_settings.json, and documented .roo skills/rules surfaces.",
    vendor: "Roo Code",
  },
  {
    id: "hermes",
    label: "Hermes",
    status: "supported",
    kind: "terminal",
    note: "Backed by ~/.hermes/config.yaml MCP configuration and native ~/.hermes/skills.",
    vendor: "Hermes",
  },
  {
    id: "openclaw",
    label: "OpenClaw",
    status: "supported",
    kind: "terminal",
    note: "Backed by nested OpenClaw MCP settings plus native user and project Agent Skills.",
    vendor: "OpenClaw",
  },
  {
    id: "github-copilot",
    label: "GitHub Copilot",
    status: "supported",
    kind: "editor",
    note: "Backed by native user/project MCP config, Copilot Agent Skills, and project instructions.",
    vendor: "GitHub / Microsoft",
  },
  {
    id: "void",
    label: "Void Editor",
    status: "supported",
    kind: "editor",
    note: "Backed by the official user-scope ~/.void-editor/mcp.json MCP configuration today.",
    vendor: "Void",
  },
  {
    id: "aider",
    label: "Aider",
    status: "supported",
    kind: "terminal",
    note: "Idempotent project-level .aider.conf.yml and .aiderinstructions.md supported.",
    vendor: "Aider",
  },
  {
    id: "cortex-code",
    label: "Cortex Code",
    status: "supported",
    kind: "terminal",
    note: "Backed by Cortex MCP config and project .snowflake/cortex/skills directory.",
    vendor: "Snowflake",
  },
  {
    id: "goose",
    label: "Goose",
    status: "supported",
    kind: "terminal",
    note: "Backed by ~/.config/goose/config.yaml MCP extensions.",
    vendor: "Block / Linux Foundation",
  },
  {
    id: "ibm-bob",
    label: "IBM Bob",
    status: "supported",
    kind: "editor",
    note: "Backed by ~/.bob/settings/mcp.json, project .bob/mcp.json, and native skills.",
    vendor: "IBM",
  },
  {
    id: "codebuddy",
    label: "CodeBuddy",
    status: "supported",
    kind: "editor",
    note: "Backed by ~/.codebuddy/.mcp.json and .mcp.json project config.",
    vendor: "Tencent Cloud",
  },
  {
    id: "opencode",
    label: "OpenCode",
    status: "supported",
    kind: "terminal",
    note: "Backed by nested mcp.servers config plus .opencode skills and AGENTS.md rules.",
    vendor: "Anomaly",
  },
  {
    id: "ante",
    label: "Ante",
    status: "supported",
    kind: "terminal",
    note: "Backed by Ante's ~/.ante/mcp.json or project .mcp.json plus native Agent Skills.",
    vendor: "Antigma Labs",
  },
  {
    id: "trae",
    label: "Trae",
    status: "supported",
    kind: "editor",
    note: "Backed by Trae's project MCP/rules paths and native user/project Agent Skills directories.",
    vendor: "ByteDance",
  },
  {
    id: "qoder",
    label: "Qoder",
    status: "supported",
    kind: "terminal",
    note: "Backed by Qoder's user/project MCP and Skills paths plus project rules.",
    vendor: "Qoder",
  },
  {
    id: "omp",
    label: "OMP (Oh My Pi)",
    status: "supported",
    kind: "terminal",
    note: "Backed by OMP-native profile-aware MCP, Skills, and Rules paths.",
    vendor: "Oh My Pi",
  },
  {
    id: "autohand",
    label: "Autohand Code",
    status: "supported",
    kind: "terminal",
    note: "Backed by Autohand's canonical JSON MCP config and native user/project Skills paths.",
    vendor: "Autohand AI",
  },
  {
    id: "crush",
    label: "Crush",
    status: "supported",
    kind: "terminal",
    note: "Backed by managed crushrc MCP blocks and native user/project Agent Skills directories.",
    vendor: "Charm",
  },
];

function deriveTargetStatus(id: IdeId): TargetStatus {
  return TARGET_CAPABILITIES[id].autoApply ? "supported" : "coming-soon";
}

export const TARGET_OPTIONS: TargetOption[] = UNSORTED_TARGET_OPTIONS.map((target) => ({
  ...target,
  status: deriveTargetStatus(target.id),
  capabilities: TARGET_CAPABILITIES[target.id],
})).sort((left, right) => left.label.localeCompare(right.label));

export const SUPPORTED_TARGET_IDS = [...ADAPTER_SUPPORTED_TARGET_IDS].sort((left, right) => {
  const leftLabel = TARGET_OPTIONS.find((target) => target.id === left)?.label ?? left;
  const rightLabel = TARGET_OPTIONS.find((target) => target.id === right)?.label ?? right;
  return leftLabel.localeCompare(rightLabel);
});

export const SUPPORTED_TARGET_COUNT = SUPPORTED_TARGET_IDS.length;

export const SKILLS_SUPPORTED_TARGET_COUNT = TARGET_OPTIONS.filter(
  (target) => target.status === "supported" && target.capabilities.supportsSkills,
).length;

export const RULES_SUPPORTED_TARGET_COUNT = TARGET_OPTIONS.filter(
  (target) => target.status === "supported" && target.capabilities.supportsRules,
).length;

export const DEFAULT_TARGET_IDS = ["claude-code"] as const;

const supportedTargetIdSet = new Set<IdeId>(SUPPORTED_TARGET_IDS);
const KNOWN_SCOPES: Scope[] = ["user", "project"];

export interface RequiredTargetFeatures {
  mcp?: boolean;
  skills?: boolean;
  rules?: boolean;
}

export function isSupportedTargetId(targetId: string): targetId is IdeId {
  return supportedTargetIdSet.has(targetId as IdeId);
}

export function getSharedTargetScopes(
  targetIds: IdeId[],
  required: RequiredTargetFeatures = {},
): Scope[] {
  if (targetIds.length === 0) {
    return [];
  }

  return KNOWN_SCOPES.filter((scope) =>
    targetIds.every((targetId) => {
      if (!TARGET_CAPABILITIES[targetId].supportedScopes.includes(scope)) return false;
      if (required.mcp && !targetSupportsFeatureScope(targetId, "mcp", scope)) return false;
      if (required.skills && !targetSupportsFeatureScope(targetId, "skills", scope)) return false;
      if (required.rules && !targetSupportsFeatureScope(targetId, "rules", scope)) return false;
      return true;
    }),
  );
}

export function resolvePreferredBundleScope(
  targetIds: IdeId[],
  required: RequiredTargetFeatures = {},
): Scope | null {
  const sharedScopes = getSharedTargetScopes(targetIds, required);

  if (sharedScopes.includes("user")) {
    return "user";
  }

  if (sharedScopes.includes("project")) {
    return "project";
  }

  return null;
}
