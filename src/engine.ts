import {
  type Option,
  type Choice,
  type Preferences,
  type Session,
  validate,
  deduplicate,
} from "./model";
export type Result = {
  ids: string[];
  count: number;
  teacherScore: number;
  preferredCount: number;
  groupScore: number;
  timePenalty: number;
  idle: number;
  consecutivePenalty: number;
  attendance: number;
  earliest: number;
  latest: number;
};
export type Request = {
  options: Option[];
  choices: Choice[];
  preferences: Preferences;
};
export function clash(a: Session, b: Session, transfer = 0) {
  return (
    a.day === b.day &&
    ((a.start < b.end && b.start < a.end) ||
      (transfer > 0 &&
        (a.end <= b.start
          ? b.start - a.end < transfer
          : b.end <= a.start && a.start - b.end < transfer)))
  );
}
export function conflicts(a: Option, b: Option, transfer = 0) {
  return a.sessions.flatMap((x) =>
    b.sessions
      .filter((y) => clash(x, y, transfer))
      .map((y) => ({ a: x, b: y })),
  );
}
export function permitted(o: Option, c: Choice, p: Preferences) {
  const teachers = [o.teacher, ...o.sessions.map((s) => s.teacher)].filter(
    Boolean,
  );
  return (
    o.reviewed &&
    !validate(o).length &&
    !c.excludeGroups.includes(o.group) &&
    !teachers.some((t) => c.excludeTeachers.includes(t)) &&
    (!c.hardTeachers ||
      (c.teachers.length > 0 &&
        o.sessions.every((s) => s.teacher.trim().length > 0) &&
        teachers.every((t) => c.teachers.includes(t)))) &&
    (!c.hardGroups || c.groups.includes(o.group)) &&
    (!p.hardTime ||
      o.sessions.every(
        (s) =>
          (p.entry === null || s.start >= p.entry) &&
          (p.exit === null || s.end <= p.exit),
      )) &&
    (!p.hardDays || o.sessions.every((s) => !p.freeDays.includes(s.day)))
  );
}
export function metrics(os: Option[], r: Request): Result {
  const ss = os.flatMap((o) => o.sessions),
    att = new Set(ss.map((s) => s.day));
  let idle = 0,
    consecutivePenalty = 0;
  for (const day of att) {
    const a = ss.filter((s) => s.day === day).sort((x, y) => x.start - y.start);
    for (let i = 1; i < a.length; i++) {
      const gap = a[i].start - a[i - 1].end;
      idle += gap;
      consecutivePenalty += Math.abs(gap - 5);
    }
  }
  let teacherScore = 0,
    groupScore = 0,
    timePenalty = 0;
  const preferred = new Set<string>();
  for (const o of os) {
    const c = r.choices.find((c) => c.code === o.code)!;
    for (const t of new Set(
      [o.teacher, ...o.sessions.map((s) => s.teacher)].filter(Boolean),
    )) {
      const n = c.teachers.indexOf(t);
      if (n >= 0) {
        teacherScore += c.teachers.length - n;
        preferred.add(t);
      }
    }
    const g = c.groups.indexOf(o.group);
    if (g >= 0) groupScore += c.groups.length - g;
  }
  for (const s of ss) {
    timePenalty +=
      Math.max(0, (r.preferences.entry ?? 0) - s.start) +
      Math.max(0, s.end - (r.preferences.exit ?? 1440)) +
      (r.preferences.freeDays.includes(s.day) ? s.end - s.start : 0);
    const shift = r.preferences.shift;
    if (shift === "morning") timePenalty += Math.max(0, s.end - 720);
    if (shift === "afternoon")
      timePenalty += Math.max(0, 720 - s.start) + Math.max(0, s.end - 1080);
    if (shift === "evening") timePenalty += Math.max(0, 1080 - s.start);
  }
  return {
    ids: os.map((o) => o.id).sort(),
    count: os.length,
    teacherScore,
    preferredCount: preferred.size,
    groupScore,
    timePenalty,
    idle,
    consecutivePenalty,
    attendance: att.size,
    earliest: ss.length ? Math.min(...ss.map((s) => s.start)) : 0,
    latest: ss.length ? Math.max(...ss.map((s) => s.end)) : 0,
  };
}
export function compare(a: Result, b: Result, p: Preferences) {
  return (
    b.count - a.count ||
    b.teacherScore - a.teacherScore ||
    b.groupScore - a.groupScore ||
    a.timePenalty - b.timePenalty ||
    (p.compact
      ? a.idle - b.idle || a.consecutivePenalty - b.consecutivePenalty
      : 0) ||
    (p.fewerDays ? a.attendance - b.attendance : 0) ||
    a.ids.join().localeCompare(b.ids.join())
  );
}
// No dominance pruning: every distinct feasible nonempty subset remains reachable.
export function* enumerate(r: Request): Generator<Result | undefined> {
  if (new Set(r.choices.map((c) => c.code)).size !== r.choices.length)
    throw Error("Hay asignaturas seleccionadas repetidas");
  if (
    ![r.preferences.entry, r.preferences.exit].every(
      (v) => v === null || Number.isInteger(v),
    ) ||
    !Number.isInteger(r.preferences.transfer) ||
    r.preferences.transfer < 0
  )
    throw Error("Preferencias horarias inválidas");
  const options = deduplicate(r.options);
  const choices = r.choices
    .map((c) => ({
      c,
      os: options.filter(
        (o) => o.code === c.code && permitted(o, c, r.preferences),
      ),
    }))
    .sort(
      (a, b) =>
        Number(b.c.required) - Number(a.c.required) ||
        a.os.length - b.os.length ||
        a.c.code.localeCompare(b.c.code),
    );
  const picked: Option[] = [];
  function* visit(i: number): Generator<Result | undefined> {
    yield undefined;
    if (i === choices.length) {
      if (picked.length) yield metrics(picked, r);
      return;
    }
    const { c, os } = choices[i];
    for (const o of os) {
      if (
        picked.some(
          (a) =>
            a.period !== o.period ||
            conflicts(a, o, r.preferences.transfer).length,
        )
      )
        continue;
      picked.push(o);
      yield* visit(i + 1);
      picked.pop();
    }
    if (!c.required) yield* visit(i + 1);
  }
  yield* visit(0);
}
export function diagnose(r: Request) {
  const entries = r.choices.map((c) => ({
    c,
    all: r.options.filter((o) => o.code === c.code),
    valid: r.options.filter(
      (o) => o.code === c.code && permitted(o, c, r.preferences),
    ),
  }));
  return entries.flatMap((a, i) => {
    const messages: string[] = [];
    if (!a.valid.length)
      messages.push(
        `${a.c.code}: ninguna opción revisada cumple las restricciones obligatorias.`,
      );
    for (const b of entries.slice(i + 1)) {
      if (
        a.valid.length &&
        b.valid.length &&
        a.valid.every((x) =>
          b.valid.every(
            (y) =>
              x.period !== y.period ||
              conflicts(x, y, r.preferences.transfer).length,
          ),
        )
      )
        messages.push(
          `${a.c.code} y ${b.c.code}: todas sus parejas de opciones permitidas son incompatibles (horario, período o traslado).`,
        );
    }
    return messages;
  });
}
