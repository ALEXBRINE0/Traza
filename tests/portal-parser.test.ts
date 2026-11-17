import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { parseDocument } from "../src/document-parser";
import { portalInterval, type TextPage } from "../src/portal-parser";
import {
  validate,
  deduplicate,
  defaults,
  confirmReviewed,
  importOptions,
} from "../src/model";
import { enumerate, type Request } from "../src/engine";

const corpus = JSON.parse(
  fs.readFileSync(
    new URL("./fixtures/portal-coordinates.json", import.meta.url),
    "utf8",
  ),
) as { file: string; pages: TextPage[] }[];
const additional = JSON.parse(
  fs.readFileSync(
    new URL("./fixtures/portal-additional-coordinates.json", import.meta.url),
    "utf8",
  ),
) as { file: string; pages: TextPage[] }[];
const raw = (group: string) =>
  corpus.find((d) => d.file === `UTP_II-2026_${group}.pdf`)!;
const parse = (group: string) => {
  const d = raw(group);
  return parseDocument(d.pages, d.file);
};

function physicalCount(options: ReturnType<typeof parseDocument>["options"]) {
  return new Set(
    options.flatMap((o) =>
      o.sessions.map((s) =>
        JSON.stringify([
          o.code,
          o.registration,
          o.group,
          o.period,
          o.campus,
          s.day,
          s.start,
          s.end,
          s.kind,
          s.teacher,
          s.room,
          s.source?.page,
        ]),
      ),
    ),
  ).size;
}
describe("PDFs del portal de matrícula: corpus real por coordenadas", () => {
  it("admite el lote completo de 70 archivos, incluidos cuatro grupos de Sistemas y dos PDFs repetidos", () => {
    expect(additional).toHaveLength(6);
    const parsed = [...corpus, ...additional].flatMap((d) => {
      const r = parseDocument(d.pages, d.file);
      expect(r.warnings).toEqual([]);
      expect(r.options.every((o) => !o.extractionIssues?.length)).toBe(true);
      expect(physicalCount(r.options)).toBe(
        d.pages.reduce(
          (n, p) => n + p.tokens.filter((t) => t.str.includes("AULA:")).length,
          0,
        ),
      );
      return r.options;
    });
    const unique = deduplicate(parsed);
    expect(unique).toHaveLength(431);
    expect(physicalCount(unique)).toBe(1756);
    const methods = unique.find(
      (o) => o.group === "1SF121" && o.code === "0638",
    )!;
    expect(methods.registration).toBe("2100");
    expect(methods.sessions.length).toBeGreaterThan(0);
    expect(
      unique
        .find((o) => o.group === "1EG101" && o.code === "7988")!
        .sources.some((s) => s.document === "HorarioGrupo (4).pdf"),
    ).toBe(true);
  });
  it("reproduce el fallo anterior y reconoce los 64 grupos, incluidas sus 67 páginas", () => {
    expect(corpus).toHaveLength(64);
    expect(corpus.reduce((n, d) => n + d.pages.length, 0)).toBe(67);
    let options = 0,
      sessions = 0,
      printedRooms = 0;
    const incomplete: string[] = [];
    for (const d of corpus) {
      const result = parseDocument(d.pages, d.file);
      expect(result.warnings, d.file).toEqual([]);
      expect(result.options.length, d.file).toBeGreaterThan(0);
      // Independent conservation check: each printed AULA belongs to one extracted session.
      const printed = d.pages.reduce(
        (n, p) => n + p.tokens.filter((t) => t.str.includes("AULA:")).length,
        0,
      );
      const found = physicalCount(result.options);
      expect(found, d.file).toBe(printed);
      printedRooms += printed;
      const expectedRows = d.pages.reduce((n, p) => {
        const header = p.tokens.find((t) => t.str === "CODASIG");
        return (
          n +
          (header
            ? p.tokens.filter(
                (t) =>
                  t.x >= 198 &&
                  t.x < 240 &&
                  t.y < header.y - 3 &&
                  /^\d+$/.test(t.str),
              ).length
            : 0)
        );
      }, 0);
      expect(
        new Set(result.options.map((o) => o.code + "|" + o.registration)).size,
        d.file,
      ).toBe(expectedRows);
      options += result.options.length;
      sessions += found;
      for (const o of result.options) {
        expect(o.group).toBe(
          d.file.replace("UTP_II-2026_", "").replace(".pdf", ""),
        );
        expect(o.period).toBe("II 2026");
        expect(o.campus).toBe("PANAMÁ");
        expect(o.registration).toMatch(/^\d+$/);
        expect(o.reviewed).toBe(false);
        expect(o.extractionIssues).toBeUndefined();
        for (const s of o.sessions) {
          expect(s.end - s.start).toBe(45);
          expect(s.room.length).toBeGreaterThan(0);
          expect(s.source?.document).toBe(d.file);
        }
        if (!o.sessions.length) incomplete.push(`${o.group}:${o.code}`);
      }
    }
    expect(options).toBe(407);
    expect(sessions).toBe(1636);
    expect(sessions).toBe(printedRooms);
    expect(incomplete.sort()).toEqual(["1EG1018:8320", "1EG1047:8320"]);
  });
  it("extrae Cálculo II con código, Codhora, profesor y cinco intervalos exactos", () => {
    const o = parse("1EG101").options.find((o) => o.code === "7988")!;
    expect(o.name).toBe("CÁLCULO II");
    expect(o.registration).toBe("8550");
    expect(o.teacher).toBe("QUIEL, ALBA DE");
    expect(o.sessions.map((s) => [s.day, s.start, s.end])).toEqual([
      [0, 670, 715],
      [1, 470, 515],
      [1, 520, 565],
      [3, 670, 715],
      [3, 720, 765],
    ]);
    expect(o.sessions.every((s) => s.room === "4-105")).toBe(true);
    expect(validate(o)).toEqual([]);
  });
  it("conserva teoría y laboratorios L de Dibujo I en sus aulas reales", () => {
    const o = parse("1EG101").options.find((o) => o.code === "1548")!;
    expect(o.registration).toBe("8552");
    expect(o.sessions).toHaveLength(6);
    expect(o.sessions.filter((s) => s.kind === "T")).toHaveLength(2);
    expect(o.sessions.filter((s) => s.kind === "L")).toHaveLength(4);
    expect(o.sessions.every((s) => s.room === "3-206")).toBe(true);
  });
  it("ofrece Física II A y B completas, incluso cuando aulas y nombres están pegados en la misma celda", () => {
    const labs = parse("1EG101").options.filter((o) => o.code === "8320");
    expect(labs.map((o) => o.labVariant)).toEqual(["A", "B"]);
    const a = labs[0],
      b = labs[1];
    expect(a.sessions).toHaveLength(6);
    expect(b.sessions).toHaveLength(6);
    expect(a.componentReview).toBeUndefined();
    expect(
      a.sessions
        .filter((s) => s.kind === "A")
        .map((s) => [s.day, s.start, s.end, s.room]),
    ).toEqual([
      [1, 770, 815, "3-219"],
      [1, 820, 865, "3-219"],
    ]);
    expect(b.sessions.filter((s) => s.kind === "B").map((s) => s.room)).toEqual(
      ["3-220", "3-220"],
    );
    expect(a.sessions.filter((s) => s.kind === "T")).toEqual(
      b.sessions.filter((s) => s.kind === "T"),
    );
    expect(a.registration).toBe(b.registration);
    expect(labs.every((o) => validate(o).length === 0 && !o.reviewed)).toBe(
      true,
    );
  });
  it("mantiene A y B como opciones diferentes aunque estén en días distintos", () => {
    const labs = parse("1EG1013").options.filter((o) => o.code === "8320");
    expect(labs).toHaveLength(2);
    expect(
      labs
        .find((o) => o.labVariant === "A")!
        .sessions.filter((s) => s.kind === "A")
        .every((s) => s.day === 1),
    ).toBe(true);
    expect(
      labs
        .find((o) => o.labVariant === "B")!
        .sessions.filter((s) => s.kind === "B")
        .every((s) => s.day === 3),
    ).toBe(true);
    expect(labs.every((o) => !o.componentReview)).toBe(true);
  });
  it("relaciona ambas páginas y ofrece Química A/B/C sin mezclar los laboratorios", () => {
    const result = parse("1EG1019");
    expect(result.options).toHaveLength(9);
    const labs = result.options.filter((o) => o.code === "1547");
    expect(labs.map((o) => o.labVariant)).toEqual(["A", "B", "C"]);
    for (const o of labs) {
      expect(o.registration).toBe("8660");
      expect(o.teacher).toBe("SANCHEZ, BLANCA");
      expect(o.sessions).toHaveLength(6);
      expect(o.sources.map((s) => s.page).sort()).toEqual([1, 2]);
      expect(o.sessions.every((s) => s.source?.page === 1)).toBe(true);
    }
    expect(
      labs
        .find((o) => o.labVariant === "B")!
        .sessions.filter((s) => s.kind === "B")
        .every((s) => s.room === "3-106"),
    ).toBe(true);
    expect(
      result.options.find((o) => o.code === "8360")!.sessions,
    ).toHaveLength(3);
  });
  it("no inventa Física II cuando la propia fuente no publica horario ni profesor", () => {
    for (const group of ["1EG1018", "1EG1047"]) {
      const o = parse(group).options.find((o) => o.code === "8320")!;
      expect(o.teacher).toBe("");
      expect(o.sessions).toEqual([]);
      expect(validate(o)).toContain("Faltan sesiones");
      expect(o.warnings.some((w) => w.includes("no indica profesor"))).toBe(
        true,
      );
    }
  });
  it("el motor encuentra las seis combinaciones de laboratorios de las seis materias de 1EG1019", () => {
    const raw = deduplicate(parse("1EG1019").options);
    const options = confirmReviewed(raw, new Set(raw.map((o) => o.id)));
    const r: Request = {
      options,
      choices: [...new Set(options.map((o) => o.code))].map((code) => ({
        code,
        required: true,
        teachers: [],
        groups: [],
        excludeTeachers: [],
        excludeGroups: [],
        hardTeachers: false,
        hardGroups: false,
      })),
      preferences: { ...defaults },
    };
    const rs = [...enumerate(r)].filter(Boolean);
    expect(rs).toHaveLength(6);
    expect(rs.every((result) => result!.count === 6)).toBe(true);
  });
  it("no asocia páginas de grupos diferentes ni inventa códigos si falta la tabla", () => {
    expect(
      parseDocument(
        [raw("1EG1019").pages[0], raw("1EG1020").pages[1]],
        "mezclado.pdf",
      ).options,
    ).toEqual([]);
    const result = parseDocument([raw("1EG1019").pages[0]], "incompleto.pdf");
    expect(result.options).toHaveLength(0);
    expect(result.warnings[0]).toContain("CODASIG/CODHORA");
  });
  it("bloquea celdas cuyo nombre no se puede relacionar inequívocamente", () => {
    const d = structuredClone(raw("1EG101"));
    for (const t of d.pages[0].tokens)
      if (t.str === "INGLES II" && t.y > 600) t.str = "ASIGNATURA DESCONOCIDA";
    const result = parseDocument(d.pages, d.file);
    expect(result.options.every((o) => !!o.extractionIssues?.length)).toBe(
      true,
    );
    expect(
      result.options.every((o) =>
        validate(o).some((e) => e.includes("sin asociar")),
      ),
    ).toBe(true);
  });
  it("el fixture no contiene correos ni URLs de la sesión", () => {
    const text = JSON.stringify([...corpus, ...additional]);
    expect(text).not.toContain("@");
    expect(text).not.toContain("https://");
  });
  it("la confirmación en lote acepta laboratorios completos y mantiene bloqueados los horarios ausentes", () => {
    const os = deduplicate([
      ...parse("1EG101").options,
      ...parse("1EG1018").options,
    ]);
    const confirmed = confirmReviewed(os, new Set(os.map((o) => o.id)));
    expect(
      confirmed.find((o) => o.group === "1EG101" && o.code === "7988")
        ?.reviewed,
    ).toBe(true);
    expect(
      confirmed.find((o) => o.group === "1EG101" && o.code === "8320")
        ?.reviewed,
    ).toBe(true);
    expect(
      confirmed.find((o) => o.group === "1EG1018" && o.code === "8320")
        ?.reviewed,
    ).toBe(false);
  });
  it("exportar/reimportar conserva registros pendientes sin tratarlos como completos", () => {
    const os = [...parse("1EG101").options, ...parse("1EG1018").options];
    const result = importOptions(JSON.parse(JSON.stringify(os)));
    expect(result).toHaveLength(10);
    expect(result.every((o) => !o.reviewed)).toBe(true);
    expect(
      result.find((o) => o.group === "1EG101" && o.code === "8320")
        ?.componentReview,
    ).toBeUndefined();
    expect(
      validate(result.find((o) => o.group === "1EG1018" && o.code === "8320")!),
    ).toContain("Faltan sesiones");
  });
  it("rechaza metadatos de revisión malformados en JSON", () => {
    const o = parse("1EG101").options[0];
    expect(() =>
      importOptions([{ ...o, componentReview: { pending: false } }]),
    ).toThrow("Estado de subdivisiones inválido");
  });
  it("no verifica una extracción con una hora malformada", () => {
    const d = structuredClone(raw("1EG101"));
    d.pages[0].tokens.find((t) => t.str === "7:50-8:35A.M.")!.str =
      "7:90-8:35A.M.";
    const result = parseDocument(d.pages, d.file);
    expect(
      result.options.every((o) =>
        o.extractionIssues?.some((e) => e.includes("intervalos")),
      ),
    ).toBe(true);
  });
  it("no adivina asociaciones si la tabla repite un nombre para códigos distintos", () => {
    const d = structuredClone(raw("1EG101"));
    d.pages[0].tokens.push(
      { str: "INGLES II", x: 21, y: 210 },
      { str: "9999", x: 207, y: 210 },
      { str: "9998", x: 244.8, y: 210 },
      { str: "Profesor de prueba", x: 282, y: 210 },
    );
    const result = parseDocument(d.pages, d.file);
    expect(
      result.options.every((o) =>
        o.extractionIssues?.some((e) => e.includes("mismo nombre")),
      ),
    ).toBe(true);
  });
});
describe("intervalos del portal", () => {
  it("lee AM/PM y cambios de mediodía sin confundir 12:00", () => {
    expect(portalInterval("7:50-8:35A.M.")).toEqual({ start: 470, end: 515 });
    expect(portalInterval("12:50-1:35P.M.")).toEqual({ start: 770, end: 815 });
    expect(portalInterval("11:30-12:15P.M.")).toEqual({ start: 690, end: 735 });
    expect(portalInterval("12:00-12:45P.M.")).toEqual({ start: 720, end: 765 });
    expect(portalInterval("18:00-19:00P.M.")).toBeNull();
    expect(portalInterval("8:35-7:50P.M.")).toBeNull();
  });
});
