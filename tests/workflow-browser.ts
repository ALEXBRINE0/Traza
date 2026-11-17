import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "../src/App";
import { type Option } from "../src/model";
const session = (day: number, start: number, end: number, kind = "T") => ({
  day,
  start,
  end,
  kind,
  teacher: "Docente de prueba",
  room: "TEST",
});
const option = (
  code: string,
  name: string,
  sessions: Option["sessions"],
): Option => ({
  id: code,
  code,
  name,
  registration: `COD-${code}`,
  group: `GR-${code}`,
  period: "II 2026",
  campus: "PANAMÁ",
  faculty: "PRUEBA",
  career: "PRUEBA",
  teacher: "Docente de prueba",
  sources: [{ document: "DATOS SINTÉTICOS DE PRUEBA", page: 1 }],
  reviewed: true,
  warnings: [],
  sessions,
});
const initialOptions = [
  option("TEST-F", "DATOS DE PRUEBA · Física", [
    session(0, 540, 600),
    session(1, 480, 540, "A"),
    session(1, 600, 660, "B"),
    session(2, 540, 600, "C"),
  ]),
  option("TEST-M", "DATOS DE PRUEBA · Matemática", [session(1, 480, 540)]),
  option("TEST-P", "DATOS DE PRUEBA · Programación", [session(3, 780, 840)]),
];
createRoot(document.getElementById("root")!).render(
  React.createElement(
    React.StrictMode,
    null,
    React.createElement(App, { initialOptions }),
  ),
);
