import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CodeBuddyAdapter } from "./codebuddy";

describe("CodeBuddyAdapter", () => {
  let tmpDir: string;
  const adapter = new CodeBuddyAdapter();

  beforeEach(() => {
    tmpDir = path.join(os.tmpdir(), `vibebasket-test-codebuddy-${Date.now()}`);
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("resolves global config path", () => {
    expect(adapter.configPath("user")).toContain(".codebuddy/.mcp.json");
  });

  it("resolves project config path", () => {
    expect(adapter.configPath("project", tmpDir)).toBe(path.join(tmpDir, ".mcp.json"));
  });

  it("has correct capabilities", () => {
    expect(adapter.supportsMcp).toBe(true);
    expect(adapter.supportsSkills).toBe(true);
    expect(adapter.supportsRules).toBe(false);
    expect(adapter.displayName).toBe("CodeBuddy");
  });

  it("applies MCP servers and creates skills directory", async () => {
    const config = { mcpServers: {} };
    const mcps = [
      {
        id: "test",
        displayName: "T",
        runtime: "npx" as const,
        command: "c",
        args: [],
        env: {},
        headers: {},
        requiredSecrets: [],
        verified: false,
      },
    ];
    const result = adapter.applyMcps(config, mcps, {}, { force: false });
    expect(result).toHaveProperty("mcpServers.test");

    await adapter.applySkills(
      [
        {
          id: "test-skill",
          displayName: "Test Skill",
          source: { type: "inline" as const, content: "test" },
          verified: false,
        },
      ],
      "project",
      tmpDir,
    );
    const skillPath = path.join(tmpDir, ".codebuddy", "skills", "test-skill", "SKILL.md");
    expect(fs.existsSync(skillPath)).toBe(true);
    expect(fs.readFileSync(skillPath, "utf8")).toContain("name: test-skill");
  });

  it("creates skills directory on applySkills", async () => {
    const originalHome = process.env.HOME;
    process.env.HOME = tmpDir;

    try {
      await adapter.applySkills(
        [
          {
            id: "hello",
            displayName: "Hello",
            source: { type: "inline" as const, content: "hi" },
            verified: false,
          },
        ],
        "user",
      );
      const skillsDir = path.join(tmpDir, ".codebuddy", "skills");
      expect(fs.existsSync(skillsDir)).toBe(true);
    } finally {
      process.env.HOME = originalHome;
    }
  });
});
