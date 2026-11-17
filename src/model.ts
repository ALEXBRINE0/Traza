export const days = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export type Session = {
  day: number;
  start: number;
  end: number;
  kind: string;
  teacher: string;
  room: string;
  source?: { document: string; page: number };
};
export type Option = {
  id: string;
  code: string;
  name: string;
  registration: string;
  group: string;
  period: string;
  campus: string;
  faculty: string;
  career: string;
  teacher: string;
  sessions: Session[];
  sources: { document: string; page: number }[];
  warnings: string[];
  reviewed: boolean;
  labVariant?: string;
  extractionIssues?: string[];
  componentReview?: {
    pending: boolean;
    variants: string[];
    originalSessions: Session[];
    selected: string[];
  };
};
export type Choice = {
  code: string;
  required: boolean;
  teachers: string[];
  groups: string[];
  excludeTeachers: string[];
  excludeGroups: string[];
  hardTeachers: boolean;
  hardGroups: boolean;
};
export type Preferences = {
  entry: number | null;
  exit: number | null;
  hardTime: boolean;
  freeDays: number[];
  hardDays: boolean;
  shift: "any" | "morning" | "afternoon" | "evening";
  compact: boolean;
  fewerDays: boolean;
  transfer: number;
};
export const defaults: Preferences = {
  entry: 420,
  exit: 1380,
  hardTime: false,
  freeDays: [],
  hardDays: false,
  shift: "any",
  compact: true,
  fewerDays: false,
  transfer: 0,
};
export const timeValue = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const clock = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
export const sessionLabel = (kind: string) =>
  kind === "T"
    ? "Teoría"
    : kind === "L"
      ? "Laboratorio"
      : /^[A-Z]$/.test(kind)
        ? `Laboratorio ${kind}`
        : kind;
export function minutes(s: string) {
  if (!/^\d{1,2}:\d{2}$/.test(s)) throw Error("Usa HH:MM");
  const [h, m] = s.split(":").map(Number);
  if (h > 23 || m > 59) throw Error("Hora fuera de rango");
  return h * 60 + m;
}
export function validate(o: Option, requireComplete = true): string[] {
  const e: string[] = [];
  if (o.extractionIssues !== undefined) {
    if (
      !Array.isArray(o.extractionIssues) ||
      o.extractionIssues.some((s) => typeof s !== "string")
    )
      e.push("Estado de extracción inválido");
    else if (requireComplete && o.extractionIssues.length)
      e.push(
        "Hay celdas sin asociar: corrige o completa la extracción antes de confirmar",
      );
  }
  if (o.componentReview !== undefined) {
    const r = o.componentReview;
    if (
      !r ||
      typeof r.pending !== "boolean" ||
      !Array.isArray(r.variants) ||
      r.variants.some((s) => typeof s !== "string") ||
      !Array.isArray(r.originalSessions) ||
      r.originalSessions.some(
        (s) =>
          !s ||
          typeof s.kind !== "string" ||
          !Number.isInteger(s.day) ||
          !Number.isInteger(s.start) ||
          !Number.isInteger(s.end) ||
          typeof s.room !== "string" ||
          typeof s.teacher !== "string",
      ) ||
      !Array.isArray(r.selected) ||
      r.selected.some((s) => typeof s !== "string")
    )
      e.push("Estado de subdivisiones inválido");
    else if (requireComplete && r.pending)
      e.push("Confirma las subdivisiones que corresponden a esta matrícula");
  }
  for (const k of [
    "code",
    "name",
    "registration",
    "group",
    "period",
    "campus",
  ] as const)
    if (typeof o[k] !== "string" || !o[k].trim() || o[k].length > 500)
      e.push(`Falta ${k} o supera 500 caracteres`);
  for (const k of ["teacher", "faculty", "career"] as const)
    if (typeof o[k] !== "string" || o[k].length > 500)
      e.push(`Campo ${k} inválido`);
  if (
    o.labVariant !== undefined &&
    (!/^[A-Z]$/.test(o.labVariant) || ["T", "L"].includes(o.labVariant))
  )
    e.push("Laboratorio alternativo inválido");
  if (!Array.isArray(o.sessions) || (requireComplete && !o.sessions.length))
    e.push("Faltan sesiones");
  else
    for (const s of o.sessions) {
      if (
        !s ||
        !Number.isInteger(s.day) ||
        s.day < 0 ||
        s.day > 6 ||
        !Number.isInteger(s.start) ||
        !Number.isInteger(s.end) ||
        s.start < 0 ||
        s.end > 1440 ||
        s.start >= s.end
      ) {
        e.push("Sesión inválida");
        continue;
      }
      if (
        typeof s.kind !== "string" ||
        !s.kind ||
        s.kind.length > 50 ||
        typeof s.teacher !== "string" ||
        s.teacher.length > 500 ||
        typeof s.room !== "string" ||
        s.room.length > 500
      )
        e.push("Componente inválido");
    }
  if (
    !e.length &&
    o.labVariant &&
    (o.sessions.some(
      (s) =>
        /^[A-Z]$/.test(s.kind) && !["T", "L", o.labVariant!].includes(s.kind),
    ) ||
      !o.sessions.some((s) => s.kind === o.labVariant))
  )
    e.push(
      "La opción mezcla laboratorios alternativos o no incluye el laboratorio indicado",
    );
  if (!e.length && requireComplete) {
    const sorted = [...o.sessions].sort(
      (a, b) => a.day - b.day || a.start - b.start,
    );
    for (let i = 1; i < sorted.length; i++) {
      if (
        sorted[i].day === sorted[i - 1].day &&
        sorted[i].start < sorted[i - 1].end
      ) {
        e.push(
          "Sesiones internas superpuestas: revisa componentes alternativos",
        );
        break;
      }
    }
  }
  if (!Array.isArray(o.sources) || !o.sources.length)
    e.push("Falta procedencia");
  return [...new Set(e)];
}
export function signature(o: Option) {
  return JSON.stringify([
    o.code,
    o.registration,
    o.group,
    o.period,
    o.campus,
    o.teacher,
    o.labVariant || "",
    [...o.sessions]
      .sort(
        (a, b) =>
          a.day - b.day || a.start - b.start || a.kind.localeCompare(b.kind),
      )
      .map((s) => [s.day, s.start, s.end, s.kind, s.teacher, s.room]),
  ]);
}
export function confirmReviewed(options: Option[], ids: Set<string>): Option[] {
  return options.map((o) =>
    ids.has(o.id) && !validate(o).length ? { ...o, reviewed: true } : o,
  );
}
// The student confirmed that lettered subdivisions are selectable laboratories.
// Each alternative keeps every common session and exactly one lab's full week.
export function expandLaboratories(items: Option[]): Option[] {
  const expanded: Option[] = [];
  for (const input of items) {
    const { componentReview, ...o } = input;
    const sessions = input.labVariant
      ? input.sessions
      : componentReview?.originalSessions || input.sessions;
    const variants = [
      ...new Set(
        sessions
          .filter((s) => /^[A-Z]$/.test(s.kind) && !["T", "L"].includes(s.kind))
          .map((s) => s.kind),
      ),
    ].sort();
    if (input.labVariant || !variants.length) {
      expanded.push({ ...o, sessions });
      continue;
    }
    for (const variant of variants) {
      const option: Option = {
        ...o,
        labVariant: variant,
        sessions: sessions.filter(
          (s) => !variants.includes(s.kind) || s.kind === variant,
        ),
        warnings: [
          ...o.warnings.filter(
            (w) =>
              !w.startsWith("Subdivisiones ") &&
              !w.startsWith("Confirma las subdivisiones") &&
              !w.startsWith("Selección manual de subdivisiones:") &&
              !w.startsWith("Sesiones internas superpuestas"),
          ),
          `Laboratorio ${variant}: alternativa completa con todas las clases comunes; el motor evaluará las demás subdivisiones.`,
        ],
      };
      expanded.push(option);
    }
  }
  return deduplicate(expanded);
}
export function deduplicate(items: Option[]) {
  const map = new Map<string, Option>();
  for (const o of items) {
    const key = signature(o),
      old = map.get(key);
    if (old) {
      old.sources = [...old.sources, ...o.sources].filter(
        (s, i, a) =>
          a.findIndex((t) => t.document === s.document && t.page === s.page) ===
          i,
      );
      old.reviewed = old.reviewed && o.reviewed;
      old.warnings = [...new Set([...old.warnings, ...o.warnings])];
      if (o.componentReview?.pending) old.componentReview = o.componentReview;
      if (o.extractionIssues?.length)
        old.extractionIssues = [
          ...new Set([...(old.extractionIssues || []), ...o.extractionIssues]),
        ];
      if (old.name !== o.name) {
        old.reviewed = false;
        old.warnings = [
          ...new Set([
            ...old.warnings,
            "La misma opción aparece con nombres distintos; comprobar las fuentes",
          ]),
        ];
      }
    } else map.set(key, { ...o, id: `option-${map.size}` });
  }
  return [...map.values()];
}
export function importOptions(raw: unknown): Option[] {
  if (!Array.isArray(raw) || raw.length > 10000)
    throw Error("Se espera un arreglo JSON de hasta 10 000 opciones");
  return expandLaboratories(
    raw.map((v, i) => {
      if (!v || typeof v !== "object")
        throw Error(`Registro ${i + 1} inválido`);
      const o = {
        ...v,
        id: `json-${i}`,
        reviewed: false,
        warnings: ["Importado: revisa y confirma los componentes"],
        sources: [{ document: "Importación JSON", page: 1 }],
      } as Option;
      const e = validate(o, false);
      if (e.length) throw Error(`Registro ${i + 1}: ${e.join(", ")}`);
      o.warnings = [...o.warnings, ...validate(o)];
      return o;
    }),
  );
}
