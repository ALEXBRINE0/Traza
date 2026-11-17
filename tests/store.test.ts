import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { clearResults, putResults, resultPage } from "../src/store";
import { defaults } from "../src/model";
import { type Result } from "../src/engine";
it("aísla escrituras antiguas y borra solo la ejecución invalidada", async () => {
  await clearResults();
  const row: Result = {
    ids: ["TEST"],
    count: 1,
    teacherScore: 0,
    preferredCount: 0,
    groupScore: 0,
    timePenalty: 0,
    idle: 0,
    consecutivePenalty: 0,
    attendance: 1,
    earliest: 480,
    latest: 540,
  };
  await putResults([{ ...row, count: 2 }], defaults, "old");
  await putResults([row], defaults, "new");
  await putResults([{ ...row, count: 3 }], defaults, "old");
  for (const sort of ["preferences", "entry", "idle"] as const) {
    expect(
      (await resultPage(0, null, "", new Map(), sort, "new")).map(
        (r) => r.count,
      ),
    ).toEqual([1]);
    expect(await resultPage(0, 3, "", new Map(), sort, "new")).toHaveLength(0);
  }
  await clearResults("old");
  expect(
    await resultPage(0, null, "", new Map(), "preferences", "old"),
  ).toHaveLength(0);
  expect(
    await resultPage(0, null, "", new Map(), "preferences", "new"),
  ).toHaveLength(1);
  await clearResults();
});
it("almacena 65 resultados, pagina todos y mantiene la prioridad de cantidad", async () => {
  await clearResults();
  const rs: Result[] = Array.from({ length: 65 }, (_, i) => ({
    ids: [`id-${i}`],
    count: (i % 3) + 1,
    teacherScore: i % 5,
    preferredCount: 0,
    groupScore: 0,
    timePenalty: 0,
    idle: 0,
    consecutivePenalty: 0,
    attendance: 1,
    earliest: 480,
    latest: 540,
  }));
  await putResults(rs, defaults);
  const all: Result[] = [];
  for (let offset = 0; offset < 80; offset += 20)
    all.push(...(await resultPage(offset, null, "", new Map())));
  expect(all).toHaveLength(65);
  expect(new Set(all.map((r) => r.ids[0])).size).toBe(65);
  expect(all[0].count).toBe(3);
  for (const sort of ["entry", "idle"] as const) {
    const sorted = await resultPage(0, null, "", new Map(), sort);
    expect(sorted).toHaveLength(20);
    expect(sorted[0].count).toBe(3);
    expect(
      sorted.every((r, i) => i === 0 || sorted[i - 1].count >= r.count),
    ).toBe(true);
  }
  expect(all.every((r, i) => i === 0 || all[i - 1].count >= r.count)).toBe(
    true,
  );
  const names = new Map(
    rs.map((r) => [r.ids[0], r.ids[0] === "id-2" ? "Cálculo" : "Otra"]),
  );
  expect(await resultPage(0, 3, "cálculo", names)).toHaveLength(1);
  expect(await resultPage(0, 2, "cálculo", names)).toHaveLength(0);
  await clearResults();
  expect(await resultPage(0, null, "", names)).toHaveLength(0);
});
