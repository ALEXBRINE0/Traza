import { describe, it, expect } from "vitest";
import {
  clash,
  conflicts,
  enumerate,
  compare,
  diagnose,
  permitted,
  type Request,
  type Result,
} from "../src/engine";
import {
  defaults,
  deduplicate,
  importOptions,
  type Option,
  type Session,
  type Choice,
} from "../src/model";
const s = (start: number, end: number, day = 0, kind = "T"): Session => ({
  start,
  end,
  day,
  kind,
  teacher: "A",
  room: "1",
});
const o = (
  code: string,
  registration: string,
  sessions: Session[],
  teacher = "A",
): Option => ({
  id: "",
  code,
  name: code,
  registration,
  group: registration,
  period: "II 2026",
  campus: "VERAGUAS",
  faculty: "",
  career: "",
  teacher,
  sessions: sessions.map((s) => ({ ...s, teacher })),
  sources: [{ document: "TEST", page: 1 }],
  warnings: [],
  reviewed: true,
});
const c = (code: string, required = false): Choice => ({
  code,
  required,
  teachers: [],
  groups: [],
  excludeTeachers: [],
  excludeGroups: [],
  hardTeachers: false,
  hardGroups: false,
});
const request = (options: Option[], choices: Choice[]): Request => ({
  options: deduplicate(options),
  choices,
  preferences: { ...defaults },
});
const solve = (r: Request) =>
  [...enumerate(r)]
    .filter((r): r is Result => !!r)
    .sort((a, b) => compare(a, b, r.preferences));
describe("conflictos exactos", () => {
  it("detecta superposición de un minuto y de cinco", () => {
    expect(clash(s(480, 600), s(599, 660))).toBe(true);
    expect(clash(s(480, 600), s(595, 660))).toBe(true);
  });
  it("permite sesiones consecutivas y cinco minutos sin margen", () => {
    expect(clash(s(480, 600), s(600, 720))).toBe(false);
    expect(clash(s(480, 600), s(605, 720))).toBe(false);
  });
  it("distingue días y aplica traslado solo cuando se pide", () => {
    expect(clash(s(480, 600), s(480, 600, 1))).toBe(false);
    expect(clash(s(480, 600), s(600, 720), 5)).toBe(true);
    expect(clash(s(480, 600), s(605, 720), 5)).toBe(false);
  });
  it("revisa todas las sesiones, incluidos laboratorios de otros grupos", () => {
    const a = o("A", "g1", [s(480, 540), s(600, 660, 2, "L")]),
      b = o("B", "g2", [s(650, 700, 2)]);
    expect(conflicts(a, b)).toHaveLength(1);
    expect(solve(request([a, b], [c("A"), c("B")]))).toHaveLength(2);
  });
});
describe("enumeración exhaustiva", () => {
  it("enumera los siete subconjuntos no vacíos de tres materias compatibles", () => {
    const r = request(
      [
        o("A", "1", [s(480, 540)]),
        o("B", "2", [s(540, 600)]),
        o("C", "3", [s(600, 660)]),
      ],
      [c("A"), c("B"), c("C")],
    );
    const rs = solve(r);
    expect(rs).toHaveLength(7);
    expect(rs.map((x) => x.count)).toEqual([3, 2, 2, 2, 1, 1, 1]);
  });
  it("deduplica registros reales conservando grupos alternativos", () => {
    const a = o("A", "1", [s(480, 540)]);
    const r = request(
      [
        a,
        { ...a, sources: [{ document: "OTRO", page: 2 }] },
        o("A", "2", [s(480, 540)]),
      ],
      [c("A")],
    );
    expect(r.options).toHaveLength(2);
    expect(r.options[0].sources).toHaveLength(2);
    expect(solve(r)).toHaveLength(2);
  });
  it("respeta indispensables y demuestra incompatibilidad", () => {
    const r = request(
      [o("A", "1", [s(480, 600)]), o("B", "2", [s(500, 550)])],
      [c("A", true), c("B", true)],
    );
    expect(solve(r)).toHaveLength(0);
    expect(diagnose(r)[0]).toContain("todas sus parejas");
    r.choices[1].required = false;
    expect(solve(r)).toHaveLength(1);
    expect(solve(r)[0].ids).toContain(r.options[0].id);
  });
  it("encuentra máximo y no pierde alternativas por preferencia", () => {
    const r = request(
      [
        o("A", "1", [s(480, 540)], "Favorito"),
        o("A", "2", [s(600, 660)], "Otro"),
        o("B", "3", [s(500, 550)]),
      ],
      [{ ...c("A"), teachers: ["Favorito"] }, c("B")],
    );
    const rs = solve(r);
    expect(rs[0].count).toBe(2);
    expect(rs).toHaveLength(4);
    const set = rs.map((x) => x.ids.join()).sort();
    r.choices[0].teachers = ["Otro"];
    r.preferences.entry = 720;
    expect(
      solve(r)
        .map((x) => x.ids.join())
        .sort(),
    ).toEqual(set);
  });
  it("restricciones de profesor, grupo, días y tiempo sí excluyen", () => {
    const r = request(
      [o("A", "1", [s(480, 540)])],
      [{ ...c("A"), hardTeachers: true, teachers: ["B"] }],
    );
    expect(solve(r)).toHaveLength(0);
    r.choices = [c("A")];
    r.preferences.hardTime = true;
    r.preferences.entry = 500;
    expect(solve(r)).toHaveLength(0);
    r.preferences.hardTime = false;
    r.preferences.hardDays = true;
    r.preferences.freeDays = [0];
    expect(solve(r)).toHaveLength(0);
    r.preferences.hardDays = false;
    r.choices[0].excludeGroups = ["1"];
    expect(solve(r)).toHaveLength(0);
  });
  it("no mezcla períodos ni sedes y no usa opciones sin revisar", () => {
    const r = request(
      [
        o("A", "1", [s(480, 540)]),
        { ...o("B", "2", [s(600, 660)]), period: "I 2026" },
        { ...o("C", "3", [s(700, 750)]), reviewed: false },
      ],
      [c("A"), c("B"), c("C")],
    );
    expect(solve(r)).toHaveLength(2);
  });
  it("explicación de pareja universal considera todas las alternativas", () => {
    const r = request(
      [
        o("A", "1", [s(480, 600)]),
        o("A", "2", [s(700, 750)]),
        o("B", "3", [s(500, 550)]),
      ],
      [c("A"), c("B")],
    );
    expect(diagnose(r)).toEqual([]);
    expect(solve(r)[0].count).toBe(2);
  });
  it("coincide con fuerza bruta independiente para 20 casos pequeños", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const opts = Array.from({ length: 4 }, (_, i) =>
        [0, 1].map((j) =>
          o(String(i), `${i}-${j}`, [
            s(
              480 + ((seed * (i + 1) + j * 3) % 7) * 20,
              520 + ((seed * (i + 1) + j * 3) % 7) * 20,
              i % 2,
            ),
          ]),
        ),
      ).flat();
      const r = request(
        opts,
        [0, 1, 2, 3].map((i) => c(String(i), i === 0 && seed % 2 === 0)),
      );
      const expected: string[] = [];
      for (let n = 0; n < 81; n++) {
        let v = n;
        const picked: Option[] = [];
        let valid = true;
        for (let i = 0; i < 4; i++) {
          const q = v % 3;
          v = Math.floor(v / 3);
          if (q === 0) {
            if (r.choices[i].required) valid = false;
          } else picked.push(r.options[i * 2 + q - 1]);
        }
        for (let i = 0; i < picked.length; i++)
          for (let j = i + 1; j < picked.length; j++)
            for (const a of picked[i].sessions)
              for (const b of picked[j].sessions)
                if (a.day === b.day && a.start < b.end && b.start < a.end)
                  valid = false;
        if (valid && picked.length)
          expected.push(
            picked
              .map((x) => x.id)
              .sort()
              .join(),
          );
      }
      expect(
        solve(r)
          .map((x) => x.ids.join())
          .sort(),
      ).toEqual(expected.sort());
    }
  });
  it("JSON importado requiere revisión y rechaza intervalos inválidos", () => {
    expect(importOptions([o("A", "1", [s(480, 540)])])[0].reviewed).toBe(false);
    expect(() => importOptions([o("A", "1", [s(540, 480)])])).toThrow();
    expect(() => importOptions({})).toThrow();
  });
  it("una indispensable sin opciones jamás desaparece silenciosamente", () => {
    const r = request(
      [o("A", "1", [s(480, 540)])],
      [c("A"), c("SIN-DATOS", true)],
    );
    expect(solve(r)).toHaveLength(0);
    expect(diagnose(r)).toContain(
      "SIN-DATOS: ninguna opción revisada cumple las restricciones obligatorias.",
    );
  });
  it("permite sedes diferentes bajo los intervalos y el traslado configurado", () => {
    const r = request(
      [
        o("A", "1", [s(480, 540)]),
        { ...o("B", "2", [s(600, 660)]), campus: "PANAMÁ" },
      ],
      [c("A", true), c("B", true)],
    );
    expect(solve(r)).toHaveLength(1);
    r.preferences.transfer = 90;
    expect(solve(r)).toHaveLength(0);
  });
  it("rechaza códigos seleccionados repetidos y preferencias no enteras", () => {
    const r = request([o("A", "1", [s(480, 540)])], [c("A"), c("A")]);
    expect(() => solve(r)).toThrow("repetidas");
    r.choices = [c("A")];
    r.preferences.transfer = NaN;
    expect(() => solve(r)).toThrow("inválidas");
  });
});
