import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractConfiguredMcpIds,
  resolveRuleInventoryTargets,
  resolveRuleVerificationTargets,
  resolveSkillInventoryTargets,
  resolveSkillVerificationTargets,
} from "./config-inspection.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("config inspection", () => {
  it("extracts configured MCP ids from array and nonstandard adapter config shapes", () => {
    expect(
      extractConfiguredMcpIds({
        mcpServers: [{ name: "ctx7" }, { name: "filesystem" }],
      }),
    ).toEqual(["ctx7", "filesystem"]);

    expect(
      extractConfiguredMcpIds({
        mcp: { ctx7: { type: "remote" } },
      }),
    ).toEqual(["ctx7"]);

    expect(
      extractConfiguredMcpIds({
        extensions: { github: { type: "stdio" } },
      }),
    ).toEqual(["github"]);

    expect(extractConfiguredMcpIds({ servers: { vscode: { type: "stdio" } } })).toEqual(["vscode"]);
    expect(extractConfiguredMcpIds({ mcp_servers: { ante: { transport: "stdio" } } })).toEqual([
      "ante",
    ]);
    expect(
      extractConfiguredMcpIds({
        mcpServers: {},
        servers: { vscode: { type: "stdio" } },
      }),
    ).toEqual(["vscode"]);
    expect(
      extractConfiguredMcpIds({
        mcpServers: {},
        context_servers: { zed: { command: "node" } },
      }),
    ).toEqual(["zed"]);
    expect(
      extractConfiguredMcpIds({
        mcpServers: {},
        mcp_servers: { ante: { transport: "stdio" } },
      }),
    ).toEqual(["ante"]);
    expect(
      extractConfiguredMcpIds({
        mcp: { enabled: true, servers: [{ name: "autohand", transport: "stdio" }] },
      }),
    ).toEqual(["autohand"]);
    expect(
      extractConfiguredMcpIds({
        mcp: { servers: { openclaw: { command: "node" }, opencode: { type: "remote" } } },
      }),
    ).toEqual(["openclaw", "opencode"]);
    expect(extractConfiguredMcpIds({ mcp: { servers: {} } })).toEqual([]);
    expect(
      extractConfiguredMcpIds(
        "# >>> VIBEBASKET MCP START: crush-server <<<\nmcp add crush-server\n# >>> VIBEBASKET MCP END: crush-server <<<\n",
      ),
    ).toEqual(["crush-server"]);
  });

  it("uses the verified Roo Code and OpenCode skill/rule paths", () => {
    const rooSkillTarget = resolveSkillVerificationTargets("roocode", "project", "/tmp/demo", [
      {
        id: "publish-cli",
        displayName: "Publish CLI",
        source: { type: "inline", content: "x" },
        verified: true,
      },
    ])[0];
    expect(rooSkillTarget?.path).toBe("/tmp/demo/.roo/skills/publish-cli/SKILL.md");

    const rooRuleTarget = resolveRuleVerificationTargets("roocode", "project", "/tmp/demo", [
      { id: "always-on", displayName: "Always On", content: "x", verified: true },
    ])[0];
    expect(rooRuleTarget?.path).toBe("/tmp/demo/.roo/rules/always-on.md");

    const openCodeRuleTarget = resolveRuleVerificationTargets("opencode", "project", "/tmp/demo", [
      { id: "workspace", displayName: "Workspace", content: "x", verified: true },
    ])[0];
    expect(openCodeRuleTarget?.path).toBe("/tmp/demo/AGENTS.md");

    const windsurfRuleTarget = resolveRuleVerificationTargets("windsurf", "project", "/tmp/demo", [
      { id: "workspace", displayName: "Workspace", content: "x", verified: true },
    ])[0];
    expect(windsurfRuleTarget?.path).toBe("/tmp/demo/.devin/rules/workspace.md");
  });

  it("respects XDG_CONFIG_HOME for OpenCode global verification paths", () => {
    vi.stubEnv("XDG_CONFIG_HOME", "/tmp/xdg");

    const openCodeSkillTarget = resolveSkillVerificationTargets("opencode", "user", undefined, [
      {
        id: "release-flow",
        displayName: "Release Flow",
        source: { type: "inline", content: "x" },
        verified: true,
      },
    ])[0];

    const openCodeRuleTarget = resolveRuleVerificationTargets("opencode", "user", undefined, [
      { id: "workspace", displayName: "Workspace", content: "x", verified: true },
    ])[0];

    expect(openCodeSkillTarget?.path).toBe(
      path.join("/tmp/xdg", "opencode", "skills", "release-flow", "SKILL.md"),
    );
    expect(openCodeRuleTarget?.path).toBe(path.join("/tmp/xdg", "opencode", "AGENTS.md"));
  });

  it("keeps verification and inventory paths aligned for repaired native contracts", () => {
    const inlineSkill = {
      id: "native-skill",
      displayName: "Native Skill",
      source: { type: "inline" as const, content: "x" },
      verified: true,
    };
    const inlineRule = {
      id: "native-rule",
      displayName: "Native Rule",
      content: "x",
      verified: true,
    };

    expect(
      resolveSkillVerificationTargets("hermes", "user", undefined, [inlineSkill])[0]?.path,
    ).toBe(path.join(os.homedir(), ".hermes", "skills", "native-skill", "SKILL.md"));
    expect(
      resolveSkillVerificationTargets("openclaw", "project", "/tmp/demo", [inlineSkill])[0]?.path,
    ).toBe("/tmp/demo/.agents/skills/native-skill/SKILL.md");
    expect(
      resolveSkillVerificationTargets("github-copilot", "project", "/tmp/demo", [inlineSkill])[0]
        ?.path,
    ).toBe("/tmp/demo/.github/skills/native-skill/SKILL.md");
    expect(
      resolveSkillVerificationTargets("cortex-code", "project", "/tmp/demo", [inlineSkill])[0]
        ?.path,
    ).toBe("/tmp/demo/.snowflake/cortex/skills/native-skill/SKILL.md");
    expect(
      resolveRuleVerificationTargets("cursor", "project", "/tmp/demo", [inlineRule])[0]?.path,
    ).toBe("/tmp/demo/.cursor/rules/native-rule.mdc");
    expect(
      resolveRuleVerificationTargets("codex", "project", "/tmp/demo", [inlineRule])[0]?.path,
    ).toBe("/tmp/demo/AGENTS.md");

    expect(resolveSkillInventoryTargets("hermes", "user")[0]?.path).toBe(
      path.join(os.homedir(), ".hermes", "skills"),
    );
    expect(resolveSkillInventoryTargets("openclaw", "project", "/tmp/demo")[0]?.path).toBe(
      "/tmp/demo/.agents/skills",
    );
    expect(resolveRuleInventoryTargets("cursor", "project", "/tmp/demo")[0]).toMatchObject({
      path: "/tmp/demo/.cursor/rules",
      fileExtension: ".mdc",
    });
    expect(resolveRuleInventoryTargets("kiro", "project", "/tmp/demo")[0]?.path).toBe(
      "/tmp/demo/.kiro/steering",
    );
  });

  it("returns no verification targets for empty selections", () => {
    expect(resolveSkillVerificationTargets("void", "project", "/tmp/demo", [])).toEqual([]);
    expect(resolveRuleVerificationTargets("github-copilot", "project", "/tmp/demo", [])).toEqual(
      [],
    );
  });
});
