import { describe, expect, it } from "vitest";
import { getTargetMcpSnippet, getTargetSetupGuide, listTargetGuides } from "./target-guidance.js";

describe("target guidance", () => {
  it("lists supported targets in alphabetical order", () => {
    const targets = listTargetGuides();
    expect(targets).toHaveLength(30);
    expect(targets[0]?.label).toBe("Aider");
    expect(targets.at(-1)?.label).toBe("Zed");
  });

  it("returns MCP setup guidance for a target that supports MCP", () => {
    const guide = getTargetSetupGuide("cursor", "project");

    expect(guide.scopeSupported).toBe(true);
    expect(guide.supportsMcp).toBe(true);
    expect(guide.configPathHint).toBe("<project-root>/.cursor/mcp.json");
    expect(guide.vibebasketServer).toMatchObject({
      serverId: "vibebasket",
      command: "npx",
      args: ["-y", "vibebasket", "mcp", "serve"],
    });
  });

  it("returns a non-MCP guide for capability-limited targets", () => {
    const guide = getTargetSetupGuide("aider", "project");

    expect(guide.supportsMcp).toBe(false);
    expect(guide.vibebasketServer).toBeNull();
    expect(guide.recommendedSteps[0]).toContain("does not expose MCP");
  });

  it("returns a native JSON snippet for cursor", () => {
    const snippet = getTargetMcpSnippet("cursor", "project");

    expect(snippet.scopeSupported).toBe(true);
    expect(snippet.snippetLanguage).toBe("json");
    expect(snippet.rootField).toBe("mcpServers");
    expect(snippet.snippet).toContain('"mcpServers"');
    expect(snippet.snippet).toContain('"vibebasket"');
    expect(snippet.snippet).toContain('"command": "npx"');
  });

  it("returns a native TOML snippet for codex", () => {
    const snippet = getTargetMcpSnippet("codex", "user");

    expect(snippet.snippetLanguage).toBe("toml");
    expect(snippet.rootField).toBe("mcp_servers.vibebasket");
    expect(snippet.snippet).toContain("[mcp_servers.vibebasket]");
    expect(snippet.snippet).toContain('command = "npx"');
  });

  it("returns a native YAML snippet for continue", () => {
    const snippet = getTargetMcpSnippet("continue", "project");

    expect(snippet.snippetLanguage).toBe("yaml");
    expect(snippet.rootField).toBe("mcpServers");
    expect(snippet.snippet).toContain("mcpServers:");
    expect(snippet.snippet).toContain("- name: vibebasket");
  });

  it("returns current Antigravity, Ante, OpenCode, and Copilot paths and shapes", () => {
    expect(getTargetSetupGuide("antigravity", "project").configPathHint).toBe(
      "<project-root>/.agents/mcp_config.json",
    );
    expect(getTargetSetupGuide("ante", "user").configPathHint).toBe("~/.ante/mcp.json");
    expect(getTargetSetupGuide("ante", "project").scopeSupported).toBe(true);
    expect(getTargetSetupGuide("github-copilot", "user").configPathHint).toBe(
      "~/.copilot/mcp-config.json",
    );
    expect(getTargetMcpSnippet("ante", "project").rootField).toBe("mcpServers");
    expect(getTargetMcpSnippet("opencode", "project").rootField).toBe("mcp.servers");
    expect(getTargetMcpSnippet("openclaw", "user").rootField).toBe("mcp.servers");
  });

  it("reports unsupported MCP snippet requests honestly", () => {
    const snippet = getTargetMcpSnippet("aider", "project");

    expect(snippet.supportsMcp).toBe(false);
    expect(snippet.snippet).toBeNull();
    expect(snippet.notes[0]).toContain("does not expose MCP");
  });

  it("distinguishes an unsupported MCP scope from an unsupported target", () => {
    const guide = getTargetSetupGuide("openclaw", "project");
    const snippet = getTargetMcpSnippet("openclaw", "project");

    expect(guide.supportsMcp).toBe(true);
    expect(guide.scopeSupported).toBe(false);
    expect(guide.recommendedSteps).toContain("Choose a supported MCP scope: user.");
    expect(snippet.supportsMcp).toBe(true);
    expect(snippet.scopeSupported).toBe(false);
    expect(snippet.notes).toContain("Choose a supported MCP scope: user.");
  });
});
