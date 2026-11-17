import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "../src/App";
import { makeFavorite, writeFavorite } from "../src/favorites";
import { snapshotRequest } from "../src/request";
import { defaults, type Option } from "../src/model";
const option = (
  code: string,
  registration: string,
  start: number,
  day: number,
): Option => ({
  id: registration,
  code,
  name: `PRUEBA · ${code}`,
  registration,
  group: registration,
  period: "II 2026",
  campus: "PANAMÁ",
  faculty: "PRUEBA",
  career: "PRUEBA",
  teacher: `Docente ${registration}`,
  reviewed: true,
  warnings: [],
  sources: [{ document: "DATOS SINTÉTICOS", page: 1 }],
  sessions: [
    {
      day,
      start,
      end: start + 60,
      kind: "T",
      teacher: `Docente ${registration}`,
      room: "TEST",
    },
  ],
});
const options = [
  option("Matemática", "M1", 480, 0),
  option("Física", "F1", 600, 0),
  option("Programación", "P1", 780, 1),
  option("Matemática", "M2", 540, 0),
  option("Matemática", "M3", 720, 0),
  option("Física", "F2", 660, 0),
  option("Física", "F-CHOQUE", 550, 0),
];
const request = snapshotRequest(
  options,
  ["Matemática", "Física", "Programación"].map((code) => ({
    code,
    required: true,
    teachers: code === "Matemática" ? ["Docente M3", "Docente M2"] : [],
    groups: [],
    excludeTeachers: [],
    excludeGroups: [],
    hardTeachers: false,
    hardGroups: false,
  })),
  { ...defaults },
);
document.getElementById("seed")!.onclick = async () => {
  await writeFavorite(
    makeFavorite(
      "PRUEBA · Preferencias guardadas",
      options.slice(0, 3),
      request,
    ),
  );
  document.getElementById("seed-status")!.textContent =
    "Favorito sintético guardado. Abre Mis favoritos.";
};
createRoot(document.getElementById("root")!).render(
  React.createElement(React.StrictMode, null, React.createElement(App)),
);
