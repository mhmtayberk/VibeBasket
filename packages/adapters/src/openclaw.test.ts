import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { McpEntry, SkillEntry } from "../../core/src/manifest.js";
import type { McpConfigResult } from "./mcp-utils";
import { OpenClawAdapter } from "./openclaw.js";

describe("OpenClawAdapter", () => {
  it("should migrate the legacy dotted key into nested mcp.servers", () => {
    const adapter = new OpenClawAdapter();
    const config = {
      "mcp.servers": {
        existing: {
          command: "node",
          args: ["index.js"],
        },
      },
    };

    const newMcp: McpEntry = {
      id: "new-mcp",
      displayName: "New MCP",
      runtime: "npx",
      command: "npx",
      args: ["-y", "test-mcp"],
      env: {},
      headers: {},
      requiredSecrets: [],
      verified: false,
    };

    const result = adapter.applyMcps(config, [newMcp], {}, { force: false }) as McpConfigResult & {
      mcp: { servers: Record<string, { command?: string } | undefined> };
    };
    const servers = result.mcp.servers;
    expect(servers.existing).toBeDefined();
    const addedMcp = servers["new-mcp"];
    expect(addedMcp).toBeDefined();
    expect(addedMcp?.command).toBe("npx");
    expect(Object.prototype.hasOwnProperty.call(result, "mcp.servers")).toBe(false);
  });

  it("should write native project skills under .agents/skills", async () => {
    const adapter = new OpenClawAdapter();
    const projectRoot = path.join(os.tmpdir(), `openclaw-test-${Date.now()}`);
    await fs.mkdir(projectRoot, { recursive: true });

    try {
      const skills: SkillEntry[] = [
        {
          id: "test-skill",
          displayName: "OpenClaw Skill",
          source: {
            type: "inline",
            content: "OpenClaw custom rules content.",
          },
          verified: true,
        },
      ];

      await adapter.applySkills(skills, "project", projectRoot);

      const skillFile = path.join(projectRoot, ".agents", "skills", "test-skill", "SKILL.md");
      const skillContent = await fs.readFile(skillFile, "utf8");

      expect(skillContent).toContain("name: test-skill");
      expect(skillContent).toContain("OpenClaw custom rules content.");

      // Idempotency check with updates
      const updatedSkills: SkillEntry[] = [
        {
          id: "test-skill",
          displayName: "OpenClaw Skill",
          source: {
            type: "inline",
            content: "Updated OpenClaw system content.",
          },
          verified: true,
        },
      ];
      await adapter.applySkills(updatedSkills, "project", projectRoot);
      const afterUpdate = await fs.readFile(skillFile, "utf8");
      expect(afterUpdate).toContain("Updated OpenClaw system content.");
      expect(afterUpdate).not.toContain("OpenClaw custom rules content.");
    } finally {
      await fs.rm(projectRoot, { recursive: true, force: true });
    }
  });
});
