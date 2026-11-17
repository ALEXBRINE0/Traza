import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { defaults, type Option } from "../src/model";
import { snapshotRequest } from "../src/request";
import { enumerate, type Result } from "../src/engine";
import {
  makeFavorite,
  replacementRequest,
  registrationKey,
  writeFavorite,
  readFavorites,
  removeFavorite,
  restoreFavorite,
} from "../src/favorites";
const option = (
  code: string,
  registration: string,
  start: number,
  day = 0,
): Option => ({
  id: registration,
  code,
  name: code,
  registration,
  group: registration,
  period: "II 2026",
  campus: "PANAMÁ",
  faculty: "",
  career: "",
  teacher: registration,
  reviewed: true,
  warnings: [],
  sources: [{ document: "documento-privado.pdf", page: 1 }],
  sessions: [
    {
      day,
      start,
      end: start + 60,
      kind: "T",
      teacher: registration,
      room: "TEST",
      source: { document: "documento-privado.pdf", page: 1 },
    },
  ],
});
const a = option("A", "A1", 480),
  b = option("B", "B1", 600),
  a2 = option("A", "A2", 540),
  aBad = option("A", "A3", 610),
  b2 = option("B", "B2", 660),
  c = option("C", "C1", 720);
const request = () =>
  snapshotRequest(
    [a, b, a2, aBad, b2, c],
    ["A", "B"].map((code) => ({
      code,
      required: true,
      teachers: [],
      groups: [],
      excludeTeachers: [],
      excludeGroups: [],
      hardTeachers: false,
      hardGroups: false,
    })),
    { ...defaults },
  );
const favorite = () => makeFavorite("Mi plan", [a, b], request());
const solve = (f = favorite(), affected = ["A"], targets = affected) => {
  const r = replacementRequest(f, affected, targets);
  return [...enumerate(r)]
    .filter((x): x is Result => !!x)
    .map((x) => x.ids.map((id) => r.options.find((o) => o.id === id)!));
};
it("reemplaza solo A, conserva B exacta y descarta el grupo que choca", () => {
  expect(solve().map((os) => os.map((o) => o.registration).sort())).toEqual([
    ["A2", "B1"],
  ]);
});
it("reemplaza dos materias conjuntamente sin perder las sesiones", () => {
  expect(
    solve(favorite(), ["A", "B"]).map((os) =>
      os.map((o) => o.registration).sort(),
    ),
  ).toEqual([["A2", "B2"]]);
});
it("permite otra asignatura manteniendo la materia fija", () => {
  expect(
    solve(favorite(), ["A"], ["C"])[0]
      .map((o) => o.registration)
      .sort(),
  ).toEqual(["B1", "C1"]);
});
it("recuerda códigos agotados entre intentos", () => {
  const f = favorite();
  f.unavailable = [registrationKey(a2)];
  expect(solve(f)).toEqual([]);
});
it("no ofrece otra letra del mismo código agotado", () => {
  const f = favorite();
  const v = {
    ...a,
    labVariant: "A",
    sessions: [...a.sessions, { ...a.sessions[0], day: 1, kind: "A" }],
  };
  f.selected[0] = v;
  f.request.options.push({
    ...v,
    labVariant: "B",
    sessions: [...a.sessions, { ...a.sessions[0], day: 2, kind: "B" }],
  });
  expect(solve(f).every((os) => os.every((o) => o.registration !== "A1"))).toBe(
    true,
  );
});
it("respeta restricciones obligatorias y no convierte preferencias flexibles en exclusiones", () => {
  const f = favorite();
  f.request.choices[0].teachers = ["A1"];
  expect(solve(f)).toHaveLength(1);
  f.request.choices[0].hardTeachers = true;
  expect(solve(f)).toHaveLength(0);
});
it("no mezcla períodos", () => {
  const f = favorite();
  f.request.options = f.request.options.map((o) =>
    o.registration === "A2" ? { ...o, period: "I 2027" } : o,
  );
  expect(solve(f)).toEqual([]);
});
it("rechaza favorito con conflicto o datos incompletos", () => {
  expect(() =>
    makeFavorite("mal", [a, { ...b, sessions: a.sessions }], request()),
  ).toThrow();
  expect(() =>
    makeFavorite("mal", [{ ...a, sessions: [] }], request()),
  ).toThrow();
});
it("guarda una copia independiente y conserva favoritos al reabrir IndexedDB", async () => {
  const f = favorite();
  await writeFavorite(f);
  f.selected[0].name = "EDITADO";
  const loaded = (await readFavorites()).find((x) => x.id === f.id)!;
  expect(loaded.selected[0].name).toBe("A");
  expect(solve(loaded)).toHaveLength(1);
  await removeFavorite(f.id);
  expect((await readFavorites()).some((x) => x.id === f.id)).toBe(false);
});
it("restaura respaldo válido con identidad nueva y rechaza entradas corruptas", () => {
  const f = favorite();
  const restored = restoreFavorite(JSON.parse(JSON.stringify(f)));
  expect(restored.id).not.toBe(f.id);
  expect(solve(restored)).toHaveLength(1);
  for (const bad of [
    null,
    {},
    { ...f, version: 8 },
    {
      ...f,
      request: { ...f.request, preferences: { ...defaults, transfer: -1 } },
    },
    { ...f, selected: [null] },
  ])
    expect(() => restoreFavorite(bad)).toThrow();
});
it("rechaza favoritos excesivos sin modificar el anterior", async () => {
  const f = favorite();
  await writeFavorite(f);
  const tooLarge = { ...f, name: "á".repeat(6 * 1024 * 1024) };
  await expect(writeFavorite(tooLarge)).rejects.toThrow("10 MB");
  expect((await readFavorites()).find((x) => x.id === f.id)?.name).toBe(
    "Mi plan",
  );
  await removeFavorite(f.id);
});
it("evalúa también la sesión de laboratorio al buscar reemplazos", () => {
  const f = favorite();
  f.request.options = f.request.options.map((o) =>
    o.registration === "A2"
      ? { ...o, sessions: [...o.sessions, { ...b.sessions[0], kind: "L" }] }
      : o,
  );
  expect(solve(f)).toEqual([]);
});

it("ordena reemplazos con las preferencias guardadas sin perder alternativas válidas", async () => {
  const { compare } = await import("../src/engine");
  const { putResults, resultPage, clearResults } = await import("../src/store");
  const f = favorite();
  f.request.options.push({
    ...option("A", "A4", 720),
    teacher: "Favorito",
    sessions: [
      { ...a2.sessions[0], start: 720, end: 780, teacher: "Favorito" },
    ],
  });
  f.request.choices[0].teachers = ["Favorito", "A2"];
  const r = replacementRequest(f, ["A"], ["A"]);
  const rows = [...enumerate(r)].filter((v): v is Result => !!v);
  expect(rows).toHaveLength(2);
  rows.sort((a, b) => compare(a, b, r.preferences));
  expect(
    r.options.find(
      (o) =>
        o.id ===
        rows[0].ids.find(
          (id) => r.options.find((o) => o.id === id)?.code === "A",
        ),
    )?.registration,
  ).toBe("A4");
  await putResults(rows, r.preferences, "favorite-order-test");
  const stored = await resultPage(
    0,
    null,
    "",
    new Map(),
    "preferences",
    "favorite-order-test",
  );
  expect(stored.map((x) => x.ids)).toEqual(rows.map((x) => x.ids));
  await clearResults("favorite-order-test");
});
