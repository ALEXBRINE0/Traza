import {
  type Option,
  type Session,
  expandLaboratories,
  validate,
} from "./model";
export type Token = {
  str: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
};
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
function time(s: string) {
  const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  return (
    (Number(m[1]) % 12) * 60 +
    Number(m[2]) +
    (m[3].toUpperCase() === "PM" ? 720 : 0)
  );
}
// Adapter for the inspected Veraguas grid. Unknown layouts fail closed.
export function parsePage(
  tokens: Token[],
  document: string,
  page: number,
): { options: Option[]; warnings: string[] } {
  const t = tokens.filter((t) => t.str.trim()),
    warnings: string[] = [];
  if (t.length < 15)
    return {
      options: [],
      warnings: [
        `Página ${page}: sin texto suficiente; puede ser un PDF escaneado. No se ejecutó OCR.`,
      ],
    };
  const headers = [
    "LUNES",
    "MARTES",
    "MIERCOLES",
    "JUEVES",
    "VIERNES",
    "SABADO",
    "DOMINGO",
  ].map((name) => t.find((a) => clean(a.str) === name));
  const table = t.find((a) => clean(a.str) === "C. ASIG."),
    hour = t.find((a) => clean(a.str) === "C. HORA");
  if (headers.some((h) => !h) || !table || !hour)
    return {
      options: [],
      warnings: [
        `Página ${page}: formato no compatible; utiliza revisión manual o JSON.`,
      ],
    };
  const hs = headers as Token[];
  const step = (hs[6].x - hs[0].x) / 6;
  const group =
    t
      .find((a) => /^\d[A-Z]{1,4}\d{2,}/.test(a.str.trim()) && a.y > hs[0].y)
      ?.str.trim() || "";
  const period =
    t
      .find((a) => /^(I|II|III|VERANO)\s+20\d{2}$/.test(clean(a.str)))
      ?.str.trim() || "";
  const campus =
    t
      .find(
        (a) =>
          a.y > hs[0].y &&
          [
            "VERAGUAS",
            "PANAMA",
            "CHIRIQUI",
            "AZUERO",
            "COCLE",
            "COLON",
            "BOCAS DEL TORO",
          ].includes(clean(a.str)),
      )
      ?.str.trim() || "";
  const career =
    t.find((a) => /^LICENCIATURA/.test(clean(a.str)))?.str.trim() || "";
  const faculty =
    t
      .find((a) => a.y > hs[0].y && /^INGENIER[IÍ]A DE/.test(a.str))
      ?.str.trim() || "";
  const slots = t
    .filter(
      (a) =>
        a.x < table.x / 3 &&
        time(a.str) !== null &&
        a.y < hs[0].y &&
        a.y > table.y,
    )
    .filter((a) => a.x < 60)
    .map((a) => {
      const end = t.find(
        (b) =>
          b.x > a.x + 20 &&
          b.x < 110 &&
          Math.abs(a.y - b.y) < 1 &&
          time(b.str) !== null,
      );
      return { y: a.y, start: time(a.str)!, end: end ? time(end.str)! : null };
    })
    .sort((a, b) => b.y - a.y);
  if (!slots.length)
    return {
      options: [],
      warnings: [`Página ${page}: no se pudo reconstruir la columna de horas.`],
    };
  const numbers = t.filter(
    (a) => /^\d+$/.test(a.str) && a.x < 60 && a.y < table.y && a.y > 140,
  );
  const footer = t
    .filter((a) => a.y < 140 && a.x > 90)
    .sort((a, b) => b.y - a.y || a.x - b.x)
    .map((a) => a.str)
    .join(" ");
  const options: Option[] = [];
  for (const num of numbers) {
    const row = t.filter((a) => Math.abs(a.y - num.y) < 2);
    const code =
      row.find((a) => a.x > table.x && a.x < hour.x)?.str.trim() || "";
    const registration =
      row.find((a) => a.x > hour.x && a.x < hour.x + 45)?.str.trim() || "";
    const name = row
      .filter((a) => a.x > 60 && a.x < table.x)
      .sort((a, b) => a.x - b.x)
      .map((a) => a.str)
      .join(" ");
    const teacher = row
      .filter((a) => a.x > hour.x + 45)
      .map((a) => a.str)
      .join(" ");
    const ws: string[] = [];
    const sessions: Session[] = [];
    const cells = t.filter((a) =>
      new RegExp(`^${num.str}\\(([A-Za-z]+)\\)/`).test(a.str),
    );
    for (const cell of cells) {
      const kind = cell.str.match(/\(([^)]+)\)/)![1];
      let day = -1,
        distance = Infinity;
      hs.forEach((h, i) => {
        const d = Math.abs(cell.x - h.x);
        if (d < distance) {
          distance = d;
          day = i;
        }
      });
      const slot = slots.reduce((a, b) =>
        Math.abs(b.y - cell.y) < Math.abs(a.y - cell.y) ? b : a,
      );
      if (
        distance > step / 2 ||
        Math.abs(slot.y - cell.y) > 4 ||
        slot.end === null
      ) {
        ws.push("Celda sin día/hora inequívocos");
        continue;
      }
      let st = teacher;
      if (kind !== "T") {
        const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = footer.match(
          new RegExp(`${escaped}\\(${kind}\\)\\s+(.+?)(?=\\s*-\\s*\\d+\\(|$)`),
        );
        st = m?.[1]?.replace(/\s*-\s*$/, "").trim() || "";
        if (!st) ws.push(`Profesor ${kind} no identificado`);
      }
      sessions.push({
        day,
        start: slot.start,
        end: slot.end,
        kind,
        teacher: st,
        room: "",
      });
    }
    const roomLine = t
      .filter((a) => a.x > hour.x + 45 && a.y < num.y - 3 && a.y > num.y - 15)
      .map((a) => a.str)
      .join(" ");
    // Multiple rooms on one day cannot safely be mapped to T/L by text order.
    const roomMap = [
      ...roomLine.matchAll(/\b(MI|MA|L|J|V|S|D)\s*\(([^)]+)\)/g),
    ];
    const codes = ["L", "MA", "MI", "J", "V", "S", "D"];
    for (const s of sessions) {
      const rooms = [
        ...new Set(
          roomMap.filter((m) => m[1] === codes[s.day]).map((m) => m[2]),
        ),
      ];
      if (rooms.length === 1) s.room = rooms[0];
      else ws.push("Aula por componente pendiente de revisión");
    }
    if (sessions.some((s) => !["T", "L"].includes(s.kind)))
      ws.push(
        "Subdivisiones A/B u otros componentes: confirmar si son alternativos; no se separaron automáticamente",
      );
    if (!teacher) ws.push("Profesor de teoría no identificado");
    const o: Option = {
      id: "",
      code,
      name,
      registration,
      group,
      period,
      campus,
      faculty,
      career,
      teacher,
      sessions: sessions.sort((a, b) => a.day - b.day || a.start - b.start),
      sources: [{ document, page }],
      warnings: [],
      reviewed: false,
    };
    o.warnings = [
      ...new Set([
        ...ws,
        ...validate(o),
        "Extracción pendiente de revisión contra el PDF",
      ]),
    ];
    options.push(o);
  }
  if (!options.length)
    warnings.push(`Página ${page}: tabla sin filas reconocibles.`);
  return { options: expandLaboratories(options), warnings };
}
