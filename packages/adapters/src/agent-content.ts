import fs from "node:fs/promises";
import path from "node:path";
import type { RuleEntry, SkillEntry } from "../../core/src/manifest.js";
import {
  appendManagedContentResult,
  createManagedContentResult,
  matchesManagedContent,
  upsertManagedTextFile,
} from "./managed-installs";
import { assertPathWithoutSymbolicLinks } from "./safe-path";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderSkillBody(skill: SkillEntry): string {
  if (skill.source.type === "inline") return skill.source.content;
  if (skill.source.type === "github") {
    const suffix = skill.source.path ? `/${skill.source.path}` : "";
    const ref = skill.source.ref ? ` at ${skill.source.ref}` : "";
    return `Source: GitHub - ${skill.source.repo}${suffix}${ref}`;
  }
  return `Source: npm - ${skill.source.package}@${skill.source.version}`;
}

export async function applyAgentSkills(
  skills: SkillEntry[],
  baseDir: string,
  trustedRoot?: string,
) {
  if (skills.length === 0) return createManagedContentResult();

  if (trustedRoot) {
    try {
      await assertPathWithoutSymbolicLinks(trustedRoot, baseDir);
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : "unsafe managed skills path";
      return {
        ...createManagedContentResult(),
        skipped: skills.map((skill) => ({ path: path.join(baseDir, skill.id), reason })),
      };
    }
  }
  await fs.mkdir(baseDir, { recursive: true });
  const result = createManagedContentResult();

  for (const skill of skills) {
    const content = `---\nname: ${skill.id}\ndescription: ${JSON.stringify(skill.displayName)}\n---\n\n${renderSkillBody(skill)}\n`;
    appendManagedContentResult(
      result,
      await upsertManagedTextFile({
        ...(trustedRoot ? { trustedRoot } : {}),
        registryDir: baseDir,
        targetFile: path.join(baseDir, skill.id, "SKILL.md"),
        kind: "skill",
        id: skill.id,
        content,
        isLegacyManagedContent: (currentContent) =>
          matchesManagedContent(currentContent, content, [
            `name: ${skill.id}`,
            `name: "${skill.id}"`,
            "description: Installed by VibeBasket",
          ]),
      }),
    );
  }

  return result;
}

export async function applyAlwaysRules(rules: RuleEntry[], baseDir: string, trustedRoot?: string) {
  return applyRuleFiles(rules, baseDir, trustedRoot, true);
}

export async function applyPlainRules(rules: RuleEntry[], baseDir: string, trustedRoot?: string) {
  return applyRuleFiles(rules, baseDir, trustedRoot, false);
}

async function applyRuleFiles(
  rules: RuleEntry[],
  baseDir: string,
  trustedRoot: string | undefined,
  alwaysApply: boolean,
) {
  if (rules.length === 0) return createManagedContentResult();

  if (trustedRoot) {
    try {
      await assertPathWithoutSymbolicLinks(trustedRoot, baseDir);
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : "unsafe managed rules path";
      return {
        ...createManagedContentResult(),
        skipped: rules.map((rule) => ({ path: path.join(baseDir, `${rule.id}.md`), reason })),
      };
    }
  }
  await fs.mkdir(baseDir, { recursive: true });
  const result = createManagedContentResult();

  for (const rule of rules) {
    const frontmatter = alwaysApply ? "---\nalwaysApply: true\n---\n\n" : "";
    const content = `${frontmatter}# ${rule.displayName}\n\n${rule.content.trim()}\n`;
    appendManagedContentResult(
      result,
      await upsertManagedTextFile({
        ...(trustedRoot ? { trustedRoot } : {}),
        registryDir: baseDir,
        targetFile: path.join(baseDir, `${rule.id}.md`),
        kind: "rule",
        id: rule.id,
        content,
        isLegacyManagedContent: (currentContent) =>
          matchesManagedContent(currentContent, content, [rule.displayName]),
      }),
    );
  }

  return result;
}

export async function applyRulesToInstructionFile(
  rules: RuleEntry[],
  targetFile: string,
  trustedRoot?: string,
) {
  if (rules.length === 0) return createManagedContentResult();

  if (trustedRoot) {
    try {
      await assertPathWithoutSymbolicLinks(trustedRoot, targetFile);
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : "unsafe instruction file path";
      return {
        ...createManagedContentResult(),
        skipped: rules.map(() => ({ path: targetFile, reason })),
      };
    }
  }

  let original = "";
  let existed = true;
  try {
    original = await fs.readFile(targetFile, "utf8");
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    existed = false;
  }

  let content = original;
  for (const rule of rules) {
    const startTag = `<!-- >>> VIBEBASKET START: ${rule.id} <<< -->`;
    const endTag = `<!-- >>> VIBEBASKET END: ${rule.id} <<< -->`;
    const block = `${startTag}\n## ${rule.displayName}\n\n${rule.content.trim()}\n${endTag}`;
    const pattern = new RegExp(`${escapeRegExp(startTag)}[\\s\\S]*?${escapeRegExp(endTag)}`);
    content = pattern.test(content)
      ? content.replace(pattern, block)
      : content.trim()
        ? `${content.trimEnd()}\n\n${block}`
        : block;
  }

  const normalized = `${content.trimEnd()}\n`;
  const result = createManagedContentResult();
  if (normalized === original) {
    result.unchanged.push(targetFile);
    return result;
  }

  await fs.mkdir(path.dirname(targetFile), { recursive: true });
  if (existed) await fs.writeFile(`${targetFile}.bak.${Date.now()}`, original, "utf8");
  await fs.writeFile(targetFile, normalized, "utf8");
  (existed ? result.updated : result.written).push(targetFile);
  return result;
}
