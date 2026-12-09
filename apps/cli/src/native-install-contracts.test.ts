import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getFeatureScopes } from "@vibebasket/adapters";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RuleEntry, SkillEntry } from "../../../packages/core/src/manifest.js";
import { verifyTargetInstall } from "./install-verification.js";
import { getAllAdapters } from "./runtime/adapters.js";

const skill: SkillEntry = {
  id: "manual-contract-skill",
  displayName: "Manual Contract Skill",
  source: { type: "inline", content: "Verify the native installation contract." },
  verified: true,
};

const rule: RuleEntry = {
  id: "manual-contract-rule",
  displayName: "Manual Contract Rule",
  content: "Verify the native rule contract before finishing.",
  verified: true,
};

describe("native installer and CLI verification contracts", () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "vibebasket-native-contracts-"));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("verifies every project-scoped native Skill and Rule artifact after writing it", async () => {
    for (const [targetId, adapter] of getAllAdapters()) {
      const projectRoot = path.join(tempRoot, targetId);
      await fs.mkdir(projectRoot, { recursive: true });

      const expectedSkills = getFeatureScopes(adapter, "skills").includes("project") ? [skill] : [];
      const expectedRules = getFeatureScopes(adapter, "rules").includes("project") ? [rule] : [];

      if (expectedSkills.length > 0) {
        await adapter.applySkills?.(expectedSkills, "project", projectRoot);
      }
      if (expectedRules.length > 0) {
        await adapter.applyRules?.(expectedRules, "project", projectRoot);
      }

      const verification = await verifyTargetInstall(targetId, adapter, "project", projectRoot, {
        mcps: [],
        skills: expectedSkills,
        rules: expectedRules,
      });

      expect(verification.ok, `${targetId}: ${JSON.stringify(verification)}`).toBe(true);
    }
  });
});
