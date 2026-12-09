import { describe, expect, it } from "vitest";
import { getLocalVibeBasketMcpSnippet } from "./local-mcp-snippets";

describe("local MCP snippets", () => {
  it("renders JSON shape for cursor", () => {
    const snippet = getLocalVibeBasketMcpSnippet("cursor");

    expect(snippet.format).toBe("json");
    expect(snippet.rootField).toBe("mcpServers");
    expect(snippet.snippet).toContain('"mcpServers"');
    expect(snippet.snippet).toContain('"vibebasket"');
  });

  it("renders YAML shape for continue", () => {
    const snippet = getLocalVibeBasketMcpSnippet("continue");

    expect(snippet.format).toBe("yaml");
    expect(snippet.rootField).toBe("mcpServers");
    expect(snippet.snippet).toContain("mcpServers:");
    expect(snippet.snippet).toContain("- name: vibebasket");
  });

  it("renders TOML shape for codex", () => {
    const snippet = getLocalVibeBasketMcpSnippet("codex");

    expect(snippet.format).toBe("toml");
    expect(snippet.rootField).toBe("mcp_servers.vibebasket");
    expect(snippet.snippet).toContain("[mcp_servers.vibebasket]");
    expect(snippet.snippet).toContain('command = "npx"');
  });

  it("renders native VS Code, Ante, Autohand, and Crush shapes", () => {
    expect(getLocalVibeBasketMcpSnippet("vscode")).toMatchObject({
      format: "json",
      rootField: "servers",
    });
    expect(getLocalVibeBasketMcpSnippet("ante")).toMatchObject({
      format: "json",
      rootField: "mcpServers",
    });

    const openCode = getLocalVibeBasketMcpSnippet("opencode");
    expect(openCode.rootField).toBe("mcp.servers");
    expect(openCode.snippet).toContain('"disabled": false');

    const openClaw = getLocalVibeBasketMcpSnippet("openclaw");
    expect(openClaw.rootField).toBe("mcp.servers");
    expect(openClaw.snippet).toContain('"servers"');

    const autohand = getLocalVibeBasketMcpSnippet("autohand");
    expect(autohand.rootField).toBe("mcp.servers");
    expect(autohand.snippet).toContain('"servers": [');

    const crush = getLocalVibeBasketMcpSnippet("crush");
    expect(crush.format).toBe("shell");
    expect(crush.snippet).toContain("mcp add vibebasket");
  });
});
