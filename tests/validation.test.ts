import { it, expect } from "vitest";
import { defaults, deduplicate, type Option } from "../src/model";
import { permitted } from "../src/engine";
const a: Option = {
  id: "a",
  code: "A",
  name: "A",
  registration: "1",
  group: "1",
  period: "II 2026",
  campus: "VERAGUAS",
  teacher: "",
  faculty: "",
  career: "",
  sources: [{ document: "TEST", page: 1 }],
  reviewed: true,
  warnings: [],
  sessions: [
    { day: 0, start: 480, end: 525, kind: "T", teacher: "", room: "" },
  ],
};
it("un profesor desconocido no satisface una lista obligatoria", () => {
  expect(
    permitted(
      a,
      {
        code: "A",
        required: true,
        teachers: ["Favorito"],
        groups: [],
        excludeGroups: [],
        excludeTeachers: [],
        hardTeachers: true,
        hardGroups: false,
      },
      defaults,
    ),
  ).toBe(false);
});
it("nombres divergentes de una misma opción obligan a revisar", () => {
  const rs = deduplicate([a, { ...a, name: "OTRO NOMBRE" }]);
  expect(rs).toHaveLength(1);
  expect(rs[0].reviewed).toBe(false);
  expect(rs[0].warnings).toHaveLength(1);
});
