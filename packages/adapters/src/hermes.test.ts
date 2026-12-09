import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { McpEntry, SkillEntry } from "../../core/src/manifest.js";
import { HermesAdapter } from "./hermes.js";
import type { McpConfigResult } from "./mcp-utils";

type HermesInternals = {
  parseYaml: (input: string) => { mcp_servers: Record<string, unknown> };
  serializeYaml: (config: unknown, raw: string) => string;
};

describe("HermesAdapter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should preserve the canonical shape of servers without args or env", () => {
    const adapter = new HermesAdapter();
    const adapterWithInternals = adapter as unknown as HermesInternals;
    const existingYaml = 'mcp_servers:\n  existing:\n    command: "node"\n';
    const parsedConfig = adapterWithInternals.parseYaml(existingYaml);

    const existingMcp: McpEntry = {
      id: "existing",
      displayName: "Existing MCP",
      runtime: "node",
      command: "node",
      args: [],
      env: {},
      headers: {},
      requiredSecrets: [],
      verified: false,
    };

    expect(adapter.applyMcps(parsedConfig, [existingMcp], {}, { force: true })).toEqual(
      parsedConfig,
    );
  });

  it("should merge new MCPs into YAML config preserving comments", () => {
    const adapter = new HermesAdapter();
    const existingYaml = `# System Hermes Configuration File\n\n# Existing Servers Block\nmcp_servers:\n  existing:\n    command: "node"\n    args:\n      - "index.js"\n`;

    const newMcp: McpEntry = {
      id: "new-mcp",
      displayName: "New MCP",
      runtime: "npx",
      command: "npx",
      args: ["-y", "test-mcp"],
      env: {
        API_KEY: "secret123",
      },
      headers: {},
      requiredSecrets: [],
      verified: false,
    };

    const adapterWithInternals = adapter as unknown as HermesInternals;
    const parsedConfig = adapterWithInternals.parseYaml(existingYaml);
    const existingServer = parsedConfig.mcp_servers.existing as { command?: string } | undefined;
    expect(existingServer).toBeDefined();
    expect(existingServer?.command).toBe("node");

    const mergedConfig = adapter.applyMcps(
      parsedConfig,
      [newMcp],
      {},
      { force: false },
    ) as McpConfigResult & { mcp_servers: Record<string, Record<string, string>> };
    expect(mergedConfig.mcp_servers.existing).toBeDefined();
    const addedMcp = mergedConfig.mcp_servers["new-mcp"];
    expect(addedMcp).toBeDefined();
    if (!addedMcp) {
      throw new Error("Expected new-mcp to be present");
    }
    expect(addedMcp.command).toBe("npx");

    const serialized = adapterWithInternals.serializeYaml(mergedConfig, existingYaml);
    expect(serialized).toContain("# System Hermes Configuration File");
    expect(serialized).toContain("mcp_servers:");
    expect(serialized).toContain("new-mcp:");
    expect(serialized).toContain('command: "npx"');
  });

  it("should write native user skills with valid SKILL.md frontmatter", async () => {
    const adapter = new HermesAdapter();
    const projectRoot = path.join(os.tmpdir(), `hermes-test-${Date.now()}`);
    await fs.mkdir(projectRoot, { recursive: true });
    vi.spyOn(os, "homedir").mockReturnValue(projectRoot);

    try {
      const skills: SkillEntry[] = [
        {
          id: "test-skill",
          displayName: "Hermes Skill",
          source: {
            type: "inline",
            content: "Hermes system instructions content.",
          },
          verified: true,
        },
      ];

      await adapter.applySkills(skills, "user");

      const skillFile = path.join(projectRoot, ".hermes", "skills", "test-skill", "SKILL.md");
      const skillContent = await fs.readFile(skillFile, "utf8");

      expect(skillContent).toContain("name: test-skill");
      expect(skillContent).toContain('description: "Hermes Skill"');
      expect(skillContent).toContain("Hermes system instructions content.");

      // Idempotency check with updates
      const updatedSkills: SkillEntry[] = [
        {
          id: "test-skill",
          displayName: "Hermes Skill",
          source: {
            type: "inline",
            content: "Updated Hermes system content.",
          },
          verified: true,
        },
      ];
      await adapter.applySkills(updatedSkills, "user");
      const afterUpdate = await fs.readFile(skillFile, "utf8");
      expect(afterUpdate).toContain("Updated Hermes system content.");
      expect(afterUpdate).not.toContain("Hermes system instructions content.");
    } finally {
      await fs.rm(projectRoot, { recursive: true, force: true });
    }
  });
});
