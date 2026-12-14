import { it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import * as favorites from "../src/favorites";
import { manualBlocks } from "../src/manual-content";
it("la función de reportes no se exporta ni se anuncia en el manual", () => {
  expect(favorites).not.toHaveProperty("discrepancyReport");
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  expect(
    manualBlocks(readme).some((b) =>
      /reportar|reporte|github issue/i.test(b.text),
    ),
  ).toBe(false);
});
it("calendario y favoritos no incluyen formularios de reportes y Pages no los configura", () => {
  for (const file of [
    "../src/App.tsx",
    "../src/FavoritePanel.tsx",
    "../src/steps/ScheduleStep.tsx",
  ])
    expect(readFileSync(new URL(file, import.meta.url), "utf8")).not.toContain(
      "ReportIssue",
    );
  expect(
    readFileSync(
      new URL("../.github/workflows/pages.yml", import.meta.url),
      "utf8",
    ),
  ).not.toContain("VITE_REPORT_REPOSITORY");
  for (const file of [
    "../src/ReportIssue.tsx",
    "../src/reports.ts",
    "../.github/workflows/archive-report.yml",
    "../scripts/archive-report.mjs",
    "../reports/README.md",
  ])
    expect(existsSync(new URL(file, import.meta.url))).toBe(false);
});
