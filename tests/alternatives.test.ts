import { it, expect } from "vitest";
import { scenarios, analyzeScenario } from "../src/alternatives";
import { deduplicate, defaults, type Option } from "../src/model";
import { type Request, enumerate } from "../src/engine";
it("recomienda otro profesor solo tras verificar el horario completo y conservar indispensables", () => {
  const option = (
    code: string,
    id: string,
    start: number,
    teacher: string,
  ): Option => ({
    id,
    code,
    name: code,
    registration: id,
    group: id,
    period: "II 2026",
    campus: "VERAGUAS",
    teacher,
    faculty: "",
    career: "",
    sources: [{ document: "TEST", page: 1 }],
    reviewed: true,
    warnings: [],
    sessions: [
      { day: 0, start, end: start + 60, kind: "T", teacher, room: "" },
    ],
  });
  const r: Request = {
    options: deduplicate([
      option("A", "1", 480, "Favorito"),
      option("A", "2", 600, "Otro"),
      option("B", "3", 500, "B"),
    ]),
    choices: ["A", "B"].map((code) => ({
      code,
      required: true,
      teachers: code === "A" ? ["Favorito"] : [],
      hardTeachers: code === "A",
      groups: [],
      hardGroups: false,
      excludeGroups: [],
      excludeTeachers: [],
    })),
    preferences: { ...defaults },
  };
  expect([...enumerate(r)].filter(Boolean)).toHaveLength(0);
  expect(
    scenarios(r, { teachers: false, groups: false, time: false, days: false }),
  ).toHaveLength(0);
  const ss = scenarios(r, {
    teachers: true,
    groups: false,
    time: false,
    days: false,
  });
  expect(ss).toHaveLength(1);
  const gen = analyzeScenario(ss[0]);
  let next = gen.next();
  while (!next.done) next = gen.next();
  expect(next.value.best?.count).toBe(2);
  expect(next.value.fullWitness).toBe(true);
  expect(r.choices[0].hardTeachers).toBe(true);
  expect(ss[0].request.choices.every((c) => c.required)).toBe(true);
});
