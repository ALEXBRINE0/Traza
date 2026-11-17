import { enumerate, compare, type Request, type Result } from "./engine";
export type Relaxation = {
  teachers: boolean;
  groups: boolean;
  time: boolean;
  days: boolean;
};
export type Scenario = { label: string; request: Request };
export function scenarios(r: Request, allowed: Relaxation): Scenario[] {
  const out: Scenario[] = [];
  function changeChoice(
    index: number,
    patch: Partial<Request["choices"][number]>,
    label: string,
  ) {
    out.push({
      label,
      request: {
        ...r,
        choices: r.choices.map((c, i) =>
          i === index ? { ...c, ...patch } : c,
        ),
      },
    });
  }
  r.choices.forEach((c, i) => {
    if (allowed.teachers) {
      if (c.hardTeachers)
        changeChoice(
          i,
          { hardTeachers: false },
          `${c.code}: convertir profesores obligatorios en preferencia flexible`,
        );
      for (const teacher of c.excludeTeachers)
        changeChoice(
          i,
          { excludeTeachers: c.excludeTeachers.filter((t) => t !== teacher) },
          `${c.code}: permitir al profesor excluido ${teacher}`,
        );
    }
    if (allowed.groups) {
      if (c.hardGroups)
        changeChoice(
          i,
          { hardGroups: false },
          `${c.code}: convertir grupos obligatorios en preferencia flexible`,
        );
      for (const group of c.excludeGroups)
        changeChoice(
          i,
          { excludeGroups: c.excludeGroups.filter((g) => g !== group) },
          `${c.code}: permitir el grupo excluido ${group}`,
        );
    }
  });
  if (allowed.time && r.preferences.hardTime)
    out.push({
      label: "Convertir entrada/salida obligatorias en preferencias",
      request: { ...r, preferences: { ...r.preferences, hardTime: false } },
    });
  if (allowed.days && r.preferences.hardDays)
    for (const day of r.preferences.freeDays)
      out.push({
        label: `Permitir asistencia el día ${day + 1} (1=Lunes)`,
        request: {
          ...r,
          preferences: {
            ...r.preferences,
            freeDays: r.preferences.freeDays.filter((d) => d !== day),
          },
        },
      });
  return out;
}
// A full-count witness proves the upper bound immediately; otherwise exhaust the scenario.
export function* analyzeScenario(
  s: Scenario,
): Generator<undefined, { best: Result | null; fullWitness: boolean }> {
  let best: Result | null = null;
  for (const r of enumerate(s.request)) {
    if (r && (!best || compare(r, best, s.request.preferences) < 0)) best = r;
    if (best?.count === s.request.choices.length)
      return { best, fullWitness: true };
    yield undefined;
  }
  return { best, fullWitness: false };
}
