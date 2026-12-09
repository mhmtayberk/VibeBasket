import {
  SUPPORTED_TARGET_IDS as ADAPTER_SUPPORTED_TARGET_IDS,
  TARGET_CAPABILITIES,
} from "@vibebasket/adapters";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TARGET_IDS,
  RULES_SUPPORTED_TARGET_COUNT,
  SKILLS_SUPPORTED_TARGET_COUNT,
  SUPPORTED_TARGET_IDS,
  TARGET_OPTIONS,
  getSharedTargetScopes,
  resolvePreferredBundleScope,
} from "./targets";

describe("TARGET_OPTIONS", () => {
  it("keeps target ids unique", () => {
    const ids = TARGET_OPTIONS.map((target) => target.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only exposes supported ids in SUPPORTED_TARGET_IDS", () => {
    expect(SUPPORTED_TARGET_IDS).toEqual(
      TARGET_OPTIONS.filter((target) => target.status === "supported").map((target) => target.id),
    );
    expect(new Set(SUPPORTED_TARGET_IDS)).toEqual(new Set(ADAPTER_SUPPORTED_TARGET_IDS));
  });

  it("keeps targets alphabetically ordered by label", () => {
    expect(TARGET_OPTIONS.map((target) => target.label)).toEqual(
      [...TARGET_OPTIONS.map((target) => target.label)].sort((left, right) =>
        left.localeCompare(right),
      ),
    );
  });

  it("defaults target selection to Claude Code only", () => {
    expect(DEFAULT_TARGET_IDS).toEqual(["claude-code"]);
  });

  it("derives status and capabilities from the shared adapter registry", () => {
    for (const target of TARGET_OPTIONS) {
      expect(target.capabilities).toEqual(TARGET_CAPABILITIES[target.id]);
      expect(target.status).toBe(
        TARGET_CAPABILITIES[target.id].autoApply ? "supported" : "coming-soon",
      );
    }
  });

  it("adds the community DeepSeek-TUI with MCP and Skill support", () => {
    expect(TARGET_OPTIONS.find((target) => target.id === "deepseek-tui")).toEqual(
      expect.objectContaining({
        label: "DeepSeek-TUI (Community)",
        status: "supported",
        note: expect.stringContaining("~/.deepseek/skills"),
      }),
    );
    expect(TARGET_OPTIONS.some((target) => target.label === "DeepCode")).toBe(false);
    expect(TARGET_OPTIONS.some((target) => target.label === "Cherry Studio")).toBe(false);
  });
});

describe("target feature scopes", () => {
  it("counts only adapters that really implement skills and rules", () => {
    expect(SKILLS_SUPPORTED_TARGET_COUNT).toBe(27);
    expect(RULES_SUPPORTED_TARGET_COUNT).toBe(17);
  });

  it("supports Ante MCP and skills at user and project scope", () => {
    expect(getSharedTargetScopes(["ante"], { mcp: true })).toEqual(["user", "project"]);
    expect(getSharedTargetScopes(["ante"], { skills: true })).toEqual(["user", "project"]);
    expect(getSharedTargetScopes(["ante"], { mcp: true, skills: true })).toEqual([
      "user",
      "project",
    ]);
  });

  it("keeps Trae MCP and rules project-only while allowing skills at both scopes", () => {
    expect(getSharedTargetScopes(["trae"], { mcp: true })).toEqual(["project"]);
    expect(getSharedTargetScopes(["trae"], { rules: true })).toEqual(["project"]);
    expect(getSharedTargetScopes(["trae"], { skills: true })).toEqual(["user", "project"]);
    expect(resolvePreferredBundleScope(["trae"], { mcp: true, skills: true })).toBe("project");
  });

  it("chooses project scope when Ante is combined with project-scoped Trae MCP", () => {
    expect(getSharedTargetScopes(["ante", "trae"], { mcp: true, skills: true })).toEqual([
      "project",
    ]);
    expect(resolvePreferredBundleScope(["ante", "trae"], { mcp: true, skills: true })).toBe(
      "project",
    );
  });
});
