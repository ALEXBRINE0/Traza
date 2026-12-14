import { it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { manualBlocks } from "../src/manual-content";
import { Manual } from "../src/UserManual";
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
it("el manual del README contiene las secciones y la descarga de Horario de grupo", () => {
  const blocks = manualBlocks(readme);
  expect(blocks[0].text).toBe("Manual de usuario");
  expect(blocks.some((b) => b.text.includes("Horario de grupo"))).toBe(true);
  for (const section of [
    "Inicio",
    "Documentos",
    "Revisión",
    "Materias",
    "Preferencias",
    "Combinaciones",
    "Horario",
    "Mis favoritos",
    "Diagnóstico",
  ])
    expect(
      blocks.some((b) => b.type === "heading" && b.text.includes(section)),
    ).toBe(true);
});
it("la vista muestra el manual del README y deja fuera documentación técnica", () => {
  const html = renderToStaticMarkup(
    React.createElement(Manual, { onBack: () => {} }),
  );
  expect(html).toContain("Manual de usuario");
  expect(html).toContain("Horario de grupo");
  expect(html).not.toContain("npm ci");
  expect(html).not.toContain("manual:start");
});
it("rechaza un README sin delimitadores y trata HTML como texto", () => {
  expect(() => manualBlocks("sin manual")).toThrow();
  expect(
    manualBlocks(
      "<!-- manual:start -->\n## Manual\n\n<script>alert(1)</script>\n<!-- manual:end -->",
    )[1],
  ).toEqual({ type: "paragraph", text: "<script>alert(1)</script>" });
});
it("la app ya no contiene los textos y acciones retirados", () => {
  const app = [
    "App.tsx",
    ...readdirSync(new URL("../src/steps", import.meta.url)).map(
      (f) => `steps/${f}`,
    ),
  ]
    .map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8"))
    .join("\n");
  for (const text of [
    "Descargar plantilla JSON de prueba",
    "Abrir PDF oficial de referencia",
    "Sin cuentas. Sin contraseñas.",
    "Procesamiento local y privado",
    "Traza · Gratuito y sin registro",
    "en IndexedDB en este dispositivo.",
    "En JSON: días 0=Lunes",
  ])
    expect(app).not.toContain(text);
  expect(app).toContain("Leer manual");
  expect(app).toContain("Horario de grupo");
});
