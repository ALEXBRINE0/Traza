import { useState } from "react";
import { clock, days, sessionLabel, type Option } from "../model";
import { type Request, type Result } from "../engine";
import { Calendar } from "../Calendar";
import { FavoriteSave } from "../FavoriteSave";
import { download } from "../browser-utils";

function enrollmentSummary(options: Option[]) {
  return options
    .map(
      (o) =>
        `${o.name} (${o.code}) · Grupo ${o.group} · Codhora ${o.registration}\n${o.sessions
          .map(
            (s) =>
              `${days[s.day]} ${clock(s.start)}–${clock(s.end)} ${sessionLabel(s.kind)} ${s.teacher} ${s.room}`,
          )
          .join("\n")}`,
    )
    .join("\n\n");
}

const componentTeachers = (o: Option) =>
  [
    ...new Set(
      o.sessions.map((s) => `${sessionLabel(s.kind)}: ${s.teacher || "s/d"}`),
    ),
  ].join("; ");

export function ScheduleStep({
  active,
  run,
  options,
  onBack,
  onOpenFavorites,
}: {
  active: Result | null;
  run: Request | null;
  options: Option[];
  onBack: () => void;
  onOpenFavorites: () => void;
}) {
  const [copyMessage, setCopyMessage] = useState("");

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage("Copiado");
    } catch {
      setCopyMessage(
        "El navegador no permitió copiar; selecciona el código manualmente.",
      );
    }
  }

  return (
    <section>
      <button className="back-link" onClick={onBack}>
        ← Volver a combinaciones
      </button>
      <p className="eyebrow">PASO 06</p>
      <h1>Este puede ser tu horario.</h1>
      {active && run ? (
        <>
          <p>
            {active.count}/{run.choices.length} materias · Indispensables
            cumplidas · Cero superposiciones verificadas
          </p>
          <FavoriteSave
            key={active.ids.join()}
            options={options}
            request={run}
            onOpen={onOpenFavorites}
          />
          <Calendar options={options} />
          <h2>Códigos para matricular</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Materia</th>
                  <th>C. Asig.</th>
                  <th>Grupo</th>
                  <th>Profesor / componentes</th>
                  <th>Codhora</th>
                </tr>
              </thead>
              <tbody>
                {options.map((o) => (
                  <tr key={o.id}>
                    <td>{o.name}</td>
                    <td>{o.code}</td>
                    <td>
                      {o.group}
                      {o.labVariant && (
                        <small>Laboratorio {o.labVariant}</small>
                      )}
                    </td>
                    <td>{componentTeachers(o)}</td>
                    <td>
                      <b>{o.registration}</b>{" "}
                      <button
                        aria-label={`Copiar Codhora ${o.registration}`}
                        onClick={() => void copy(o.registration)}
                      >
                        Copiar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="toolbar">
            <button
              className="primary"
              onClick={() =>
                void copy(options.map((o) => o.registration).join("\n"))
              }
            >
              Copiar todos los códigos
            </button>
            <button
              onClick={() =>
                download(
                  "resumen-matricula.txt",
                  enrollmentSummary(options),
                  "text/plain",
                )
              }
            >
              Descargar resumen
            </button>
            <button onClick={() => window.print()}>Imprimir horario</button>
          </div>
          <p role="status">{copyMessage}</p>
          <p className="warning">
            Verifica códigos, cupos y requisitos en el sistema oficial. Esta
            herramienta no realiza la matrícula.
          </p>
        </>
      ) : (
        <div className="empty">
          <p>Selecciona una combinación del explorador.</p>
          <button onClick={onBack}>Ir a combinaciones</button>
        </div>
      )}
    </section>
  );
}
