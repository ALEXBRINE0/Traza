import { it, expect } from "vitest";
import fs from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { parsePage } from "../src/parser";
it("lee las 16 páginas del PDF oficial real por coordenadas", async () => {
  const data = new Uint8Array(
    fs.readFileSync(
      new URL("./fixtures/utp-veraguas-2026.pdf", import.meta.url),
    ),
  );
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  expect(doc.numPages).toBe(16);
  let total = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n),
      text = await page.getTextContent();
    const r = parsePage(
      text.items
        .filter((i) => "str" in i)
        .map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5] })),
      "oficial.pdf",
      n,
    );
    expect(r.options.length, `página ${n}`).toBeGreaterThan(0);
    total += r.options.length;
    expect(
      r.options.every(
        (o) =>
          o.period === "II 2026" &&
          o.group &&
          o.sessions.length &&
          o.reviewed === false,
      ),
    ).toBe(true);
    if (n === 1) {
      expect(r.options).toHaveLength(7);
      const math = r.options.find((o) => o.code === "8321")!;
      expect(math.registration).toBe("3682");
      expect(math.group).toBe("4IL121");
      expect(math.teacher).toBe("AVILA, EDUARDO");
      expect(math.sessions.map((s) => [s.day, s.start, s.end, s.kind])).toEqual(
        [
          [2, 820, 865, "T"],
          [2, 870, 915, "T"],
          [4, 920, 965, "T"],
          [4, 970, 1015, "T"],
          [4, 1020, 1065, "T"],
        ],
      );
      const data = r.options.find((o) => o.code === "8362")!;
      expect(data.sessions.filter((s) => s.kind === "L")).toHaveLength(2);
      expect(data.sessions.find((s) => s.kind === "L")!.teacher).toBe(
        "CAMARENA, ALBERTO",
      );
    }
    if (n === 2) {
      const e = r.options.find((o) => o.code === "0749")!;
      expect(
        r.options.filter((o) => o.code === "0749").map((o) => o.labVariant),
      ).toEqual(["A", "B"]);
      expect(e.componentReview).toBeUndefined();
      expect(e.reviewed).toBe(false);
    }
  }
  expect(total).toBeGreaterThan(80);
  await doc.destroy();
}, 30000);
it("identifica escaneados y formatos desconocidos sin inventar clases", () => {
  expect(parsePage([], "scan", 1).warnings[0]).toContain("escaneado");
  const r = parsePage(
    Array.from({ length: 20 }, () => ({ str: "no tabla", x: 0, y: 0 })),
    "otro",
    1,
  );
  expect(r.options).toHaveLength(0);
  expect(r.warnings[0]).toContain("no compatible");
});
