import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RuleEntry, SkillEntry } from "../../core/src/manifest.js";
import { AntigravityAdapter } from "./antigravity.js";
import { ClineCliAdapter } from "./cline-cli.js";
import { CodexAdapter } from "./codex.js";
import { CursorAdapter } from "./cursor.js";
import { GeminiCliAdapter } from "./gemini-cli.js";
import { JunieAdapter } from "./junie.js";
import { KiroAdapter } from "./kiro.js";
import { ZedAdapter } from "./zed.js";

const skill: SkillEntry = {
  id: "safe-review",
  displayName: "Safe Review",
  source: { type: "inline", content: "Review without changing unrelated files." },
  verified: true,
};

const rule: RuleEntry = {
  id: "verify-first",
  displayName: "Verify First",
  content: "Run the relevant checks before finishing.",
  verified: true,
};

describe("native agent content contracts", () => {
  let projectRoot: string;

  beforeEach(async () => {
    projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), "vibebasket-agent-contracts-"));
  });

  afterEach(async () => {
    await fs.rm(projectRoot, { recursive: true, force: true });
  });

  it("writes Antigravity project skills and plain rules to .agents", async () => {
    const adapter = new AntigravityAdapter();
    await adapter.applySkills([skill], "project", projectRoot);
    await adapter.applyRules([rule], "project", projectRoot);

    const skillContent = await fs.readFile(
      path.join(projectRoot, ".agents", "skills", skill.id, "SKILL.md"),
      "utf8",
    );
    const ruleContent = await fs.readFile(
      path.join(projectRoot, ".agents", "rules", `${rule.id}.md`),
      "utf8",
    );
    expect(skillContent).toContain("name: safe-review");
    expect(ruleContent).toBe("# Verify First\n\nRun the relevant checks before finishing.\n");
  });

  it("writes Codex project skills and preserves rules in AGENTS.md blocks", async () => {
    const adapter = new CodexAdapter();
    await adapter.applySkills?.([skill], "project", projectRoot);
    await adapter.applyRules?.([rule], "project", projectRoot);

    expect(
      await fs.readFile(path.join(projectRoot, ".agents", "skills", skill.id, "SKILL.md"), "utf8"),
    ).toContain("name: safe-review");
    expect(await fs.readFile(path.join(projectRoot, "AGENTS.md"), "utf8")).toContain(
      "<!-- >>> VIBEBASKET START: verify-first <<< -->",
    );
  });

  it("uses plain Markdown for Cline, Junie, and Kiro always-on rule directories", async () => {
    const targets = [
      { adapter: new ClineCliAdapter(), relative: ".cline/rules" },
      { adapter: new JunieAdapter(), relative: ".junie/rules" },
      { adapter: new KiroAdapter(), relative: ".kiro/steering" },
    ] as const;

    for (const target of targets) {
      await target.adapter.applyRules([rule], "project", projectRoot);
      expect(
        await fs.readFile(path.join(projectRoot, target.relative, `${rule.id}.md`), "utf8"),
      ).toBe("# Verify First\n\nRun the relevant checks before finishing.\n");
    }
  });

  it("writes Gemini and Zed project instructions to their native files", async () => {
    const geminiRoot = path.join(projectRoot, "gemini");
    const zedRoot = path.join(projectRoot, "zed");
    await fs.mkdir(geminiRoot, { recursive: true });
    await fs.mkdir(zedRoot, { recursive: true });

    await new GeminiCliAdapter().applyRules([rule], "project", geminiRoot);
    await new ZedAdapter().applyRules([rule], "project", zedRoot);

    expect(await fs.readFile(path.join(geminiRoot, "GEMINI.md"), "utf8")).toContain(
      "Run the relevant checks",
    );
    expect(await fs.readFile(path.join(zedRoot, "AGENTS.md"), "utf8")).toContain(
      "Run the relevant checks",
    );
  });

  it("writes Cursor rules as .mdc with alwaysApply frontmatter", async () => {
    await new CursorAdapter().applyRules([rule], "project", projectRoot);
    const content = await fs.readFile(
      path.join(projectRoot, ".cursor", "rules", `${rule.id}.mdc`),
      "utf8",
    );
    expect(content).toContain("alwaysApply: true");
    await expect(
      fs.access(path.join(projectRoot, ".cursor", "rules", `${rule.id}.md`)),
    ).rejects.toThrow();
  });

  it("does not create native content paths for empty selections", async () => {
    await new CodexAdapter().applySkills?.([], "project", projectRoot);
    await new GeminiCliAdapter().applyRules([], "project", projectRoot);

    await expect(fs.access(path.join(projectRoot, ".agents"))).rejects.toThrow();
    await expect(fs.access(path.join(projectRoot, "GEMINI.md"))).rejects.toThrow();
  });
});
