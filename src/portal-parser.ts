import {
  expandLaboratories,
  validate,
  type Option,
  type Session,
} from "./model";
import { type Token } from "./parser";

export type TextPage = { page: number; tokens: Token[] };
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
const compact = (s: string) => normalize(s).replace(/\s+/g, "");
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const headerDays = [
  "LUNES",
  "MARTES",
  "MIERCOLES",
  "JUEVES",
  "VIERNES",
  "SABADO",
  "DOMINGO",
];
const titlePattern = /HORARIO DE CLASES DEL GRUPO\s+([A-Z0-9-]+)/;

export function isPortalPage(page: TextPage) {
  return page.tokens.some((t) => titlePattern.test(normalize(t.str)));
}

export function portalInterval(
  text: string,
): { start: number; end: number } | null {
  const m = compact(text).match(
    /^(\d{1,2}):(\d{2})(?:([AP])\.?M\.?)?[-–](\d{1,2}):(\d{2})([AP])\.?M\.?$/,
  );
  if (!m) return null;
  const h1 = Number(m[1]),
    min1 = Number(m[2]),
    h2 = Number(m[4]),
    min2 = Number(m[5]);
  if (h1 < 1 || h1 > 12 || h2 < 1 || h2 > 12 || min1 > 59 || min2 > 59)
    return null;
  const end = (h2 % 12) * 60 + min2 + (m[6] === "P" ? 720 : 0);
  let start = (h1 % 12) * 60 + min1 + ((m[3] || m[6]) === "P" ? 720 : 0);
  // A shared PM suffix can span noon, e.g. 11:30–12:15 PM.
  if (!m[3] && start >= end && m[6] === "P" && h1 === 11 && h2 === 12)
    start -= 720;
  return start < end ? { start, end } : null;
}

function field(tokens: Token[], label: string) {
  const anchor = tokens.find((t) => normalize(t.str) === label);
  if (!anchor) return "";
  const line = tokens.filter(
    (t) => Math.abs(t.y - anchor.y) < 2 && t.x > anchor.x,
  );
  const next =
    line.filter((t) => /:$/.test(t.str.trim())).sort((a, b) => a.x - b.x)[0]
      ?.x ?? Infinity;
  return line
    .filter((t) => t.x < next)
    .sort((a, b) => a.x - b.x)
    .map((t) => t.str)
    .join(" ")
    .trim();
}
function metadata(page: TextPage) {
  const t = page.tokens.filter((t) => t.str.trim());
  return {
    group:
      t.map((t) => normalize(t.str).match(titlePattern)?.[1]).find(Boolean) ||
      "",
    period: [field(t, "PERIODO:"), field(t, "ANO:")].filter(Boolean).join(" "),
    campus: field(t, "SEDE:"),
    career: field(t, "CARRERA:"),
    faculty:
      t.find((t) => normalize(t.str).startsWith("FACULTAD "))?.str.trim() || "",
  };
}

export function parsePortalDocument(
  pages: TextPage[],
  document: string,
): { options: Option[]; warnings: string[] } {
  const warnings: string[] = [];
  if (!pages.length)
    return { options: [], warnings: [`${document}: documento sin páginas.`] };
  const meta = metadata(pages[0]);
  if (
    pages.some(
      (p) =>
        !isPortalPage(p) ||
        JSON.stringify(metadata(p)) !== JSON.stringify(meta),
    )
  )
    return {
      options: [],
      warnings: [
        `${document}: cabeceras de grupo/período no coinciden entre páginas; no se asociaron tablas de grupos distintos.`,
      ],
    };
  const options: Option[] = [];
  for (const page of pages) {
    const t = page.tokens.filter((t) => t.str.trim());
    const codeHeader = t.find((t) => compact(t.str) === "CODASIG"),
      registrationHeader = t.find((t) => compact(t.str) === "CODHORA"),
      teacherHeader = t.find((t) => normalize(t.str) === "PROFESOR"),
      emailHeader = t.find((t) => normalize(t.str) === "CORREO");
    if (!codeHeader || !registrationHeader || !teacherHeader) continue;
    const rows = t.filter(
      (t) =>
        /^\d+$/.test(t.str.trim()) &&
        t.x >= codeHeader.x &&
        t.x < registrationHeader.x &&
        t.y < codeHeader.y - 3,
    );
    for (const row of rows) {
      const line = t.filter((t) => Math.abs(t.y - row.y) < 2);
      const name = line
        .filter((t) => t.x < codeHeader.x - 2)
        .sort((a, b) => a.x - b.x)
        .map((t) => t.str)
        .join(" ")
        .trim();
      const registration =
        line
          .find(
            (t) =>
              t.x >= registrationHeader.x &&
              t.x < teacherHeader.x &&
              /^\d+$/.test(t.str.trim()),
          )
          ?.str.trim() || "";
      const teacher = line
        .filter(
          (t) =>
            t.x >= teacherHeader.x - 1 &&
            t.x < (emailHeader?.x ?? Infinity) - 2,
        )
        .sort((a, b) => a.x - b.x)
        .map((t) => t.str)
        .join(" ")
        .trim();
      options.push({
        id: "",
        code: row.str.trim(),
        name,
        registration,
        teacher,
        ...meta,
        sessions: [],
        sources: [{ document, page: page.page }],
        warnings: [],
        reviewed: false,
      });
    }
  }
  if (!options.length)
    return {
      options: [],
      warnings: [
        `${document}: no se encontró la tabla CODASIG/CODHORA completa; revisa todas las páginas del PDF.`,
      ],
    };
  const duplicateNames = new Set(
    options
      .filter((o, i, a) =>
        a.some((p, j) => i !== j && compact(p.name) === compact(o.name)),
      )
      .map((o) => compact(o.name)),
  );
  const matchers = options
    .filter(
      (o) =>
        o.name &&
        o.code &&
        o.registration &&
        !duplicateNames.has(compact(o.name)),
    )
    .map((o) => ({
      o,
      pattern: new RegExp(
        `${escape(compact(o.name))}(?:\\(([A-Z][A-Z0-9_-]{0,15})\\))?(?=AULA:|[^A-Z0-9]|$)`,
        "g",
      ),
    }))
    .sort((a, b) => b.o.name.length - a.o.name.length);
  const unmatched: string[] = duplicateNames.size
    ? [
        "La tabla contiene varias matrículas con el mismo nombre de asignatura; hace falta identificar su asociación con las celdas.",
      ]
    : [];
  for (const page of pages) {
    const tokens = page.tokens.filter((t) => t.str.trim());
    const headers = headerDays.map((day) =>
      tokens.find((t) => normalize(t.str) === day),
    );
    const hourLabels = tokens.filter(
      (t) =>
        t.x <
          Math.min(...headers.filter((h): h is Token => !!h).map((h) => h.x)) -
            20 && /\d{1,2}:\d{2}.*[-–]/.test(t.str),
    );
    if (hourLabels.some((t) => !portalInterval(t.str)))
      unmatched.push(
        `Página ${page.page}: hay intervalos de hora inválidos o ambiguos en la cuadrícula.`,
      );
    const slots = hourLabels
      .filter((t) => portalInterval(t.str))
      .sort((a, b) => b.y - a.y);
    // The second page may contain only the enrollment table. It is not an error.
    if (!slots.length) continue;
    if (headers.some((h) => !h)) {
      unmatched.push(`Página ${page.page}: faltan cabeceras de días.`);
      continue;
    }
    const centers = (headers as Token[]).map((t) => t.x + (t.width ?? 0) / 2);
    const tableTop = tokens.find((t) => compact(t.str) === "CODASIG")?.y;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i],
        interval = portalInterval(slot.str)!;
      const top = slot.y + (slot.height ?? 8) / 2;
      const bottom =
        i + 1 < slots.length
          ? slots[i + 1].y + (slots[i + 1].height ?? 8) / 2
          : tableTop === undefined
            ? 0
            : tableTop + 5;
      for (let day = 0; day < 7; day++) {
        const left =
          day === 0
            ? centers[0] - (centers[1] - centers[0]) / 2
            : (centers[day - 1] + centers[day]) / 2;
        const right =
          day === 6
            ? centers[6] + (centers[6] - centers[5]) / 2
            : (centers[day] + centers[day + 1]) / 2;
        const cell = tokens
          .filter(
            (t) =>
              t.y <= top &&
              t.y > bottom &&
              t.x + (t.width ?? 0) / 2 >= left &&
              t.x + (t.width ?? 0) / 2 < right,
          )
          .sort((a, b) => (Math.abs(b.y - a.y) < 1 ? a.x - b.x : b.y - a.y));
        if (!cell.length) continue;
        // Joining only within this spatial cell prevents day/row cross-association.
        // Removing whitespace recovers words split across PDF lines, including QUÍMIC/A.
        const text = compact(cell.map((t) => t.str).join(" "));
        const matches = matchers
          .flatMap(({ o, pattern }) =>
            [...text.matchAll(pattern)].map((m) => ({
              o,
              index: m.index!,
              end: m.index! + m[0].length,
              kind: m[1] || "T",
            })),
          )
          .sort((a, b) => a.index - b.index || b.end - a.end);
        const unique = matches.filter(
          (m, j) =>
            !matches.some(
              (n, k) => k < j && n.index <= m.index && n.end >= m.end,
            ),
        );
        if (!unique.length) {
          unmatched.push(
            `Página ${page.page}, día ${day + 1}, ${slot.str}: celda no asociada a una asignatura.`,
          );
          continue;
        }
        if ([...text.matchAll(/AULA:/g)].length > unique.length)
          unmatched.push(
            `Página ${page.page}, día ${day + 1}, ${slot.str}: hay componentes adicionales sin asociar en la celda.`,
          );
        for (let j = 0; j < unique.length; j++) {
          const m = unique[j],
            tail = text.slice(m.end, unique[j + 1]?.index ?? text.length);
          const rooms = [...tail.matchAll(/AULA:([A-Z0-9][A-Z0-9-]*)/g)].map(
            (m) => m[1],
          );
          if (rooms.length !== 1)
            m.o.warnings.push(
              `Página ${page.page}: aula del componente ${m.kind} pendiente de revisión.`,
            );
          m.o.sessions.push({
            day,
            ...interval,
            kind: m.kind,
            teacher: m.o.teacher,
            room: rooms.length === 1 ? rooms[0] : "",
            source: { document, page: page.page },
          });
        }
      }
    }
  }
  for (const o of options) {
    if (!o.teacher)
      o.warnings.push(
        "La tabla del PDF no indica profesor para esta asignatura.",
      );
    o.sessions.sort(
      (a, b) =>
        a.day - b.day || a.start - b.start || a.kind.localeCompare(b.kind),
    );
    o.sources = [
      ...o.sources,
      ...o.sessions.flatMap((s) => (s.source ? [s.source] : [])),
    ].filter(
      (s, i, a) =>
        a.findIndex((t) => t.document === s.document && t.page === s.page) ===
        i,
    );
    const variants = [
      ...new Set(
        o.sessions
          .filter((s) => !["T", "L"].includes(s.kind))
          .map((s) => s.kind),
      ),
    ].sort();
    if (variants.length)
      o.warnings.push(
        `Laboratorios ${variants.join("/")}: el motor explorará una alternativa completa por subdivisión.`,
      );
    if (o.sessions.some((s) => s.kind !== "T"))
      o.warnings.push(
        "El PDF indica un profesor por asignatura; no distingue docentes por componente.",
      );
    if (unmatched.length) o.extractionIssues = [...unmatched];
    o.warnings = [
      ...new Set([
        ...o.warnings,
        ...unmatched,
        ...validate(o),
        "Extracción del portal pendiente de revisión contra el PDF",
      ]),
    ];
  }
  return { options: expandLaboratories(options), warnings };
}
