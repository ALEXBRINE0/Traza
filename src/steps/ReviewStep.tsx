import { useState } from "react";
import {
  clock,
  confirmReviewed,
  days,
  sessionLabel,
  validate,
  type Option,
} from "../model";
import { filterCourses, type Course } from "../courses";
import { blankOption } from "../OptionEditor";
import { download } from "../browser-utils";

const columns = [
  "Estado / origen",
  "Materia / código",
  "Codhora / grupo",
  "Profesores / sesiones / laboratorios",
  "Acciones",
];

export function ReviewStep({
  options,
  courses,
  warnings,
  onChange,
  onEdit,
  onUpload,
  onContinue,
}: {
  options: Option[];
  courses: Course[];
  warnings: string[];
  onChange: (options: Option[]) => void;
  onEdit: (option: Option) => void;
  onUpload: () => void;
  onContinue: () => void;
}) {
  const [query, setQuery] = useState("");
  const visible = filterCourses(courses, query).flatMap((c) => c.options);
  const errorsById = new Map(visible.map((o) => [o.id, validate(o)]));
  const reviewed = options.filter((o) => o.reviewed).length;
  const canConfirmVisible = visible.some(
    (o) => !o.reviewed && !errorsById.get(o.id)!.length,
  );

  const setReviewed = (id: string, value: boolean) =>
    onChange(options.map((o) => (o.id === id ? { ...o, reviewed: value } : o)));

  function remove(option: Option) {
    const label = `${option.name || "esta opción"} (${option.registration || "sin Codhora"})`;
    if (window.confirm(`¿Eliminar ${label}? Esta acción no se puede deshacer.`))
      onChange(options.filter((o) => o.id !== option.id));
  }

  return (
    <section>
      <p className="eyebrow">PASO 02 · CONTROL DE CALIDAD</p>
      <h1>Revisa antes de combinar.</h1>
      <p>
        Contrasta cada opción con el PDF. Las horas incompletas o superpuestas
        impiden confirmarla. Los laboratorios A/B/C se ofrecen como alternativas
        completas; el motor explora cada uno conservando la teoría y los
        componentes comunes. La confirmación en lote solo incluye opciones
        completas de la vista actual.
      </p>
      {options.length > 0 && (
        <div className="review-progress">
          <span>
            <b>{reviewed}</b> de {options.length} opciones revisadas
          </span>
          <progress
            max={options.length}
            value={reviewed}
            aria-label="Opciones revisadas"
          />
        </div>
      )}
      {warnings.map((w, i) => (
        <p className="warning" key={i}>
          {w}
        </p>
      ))}
      <div className="toolbar">
        <input
          placeholder="Buscar materia o código"
          aria-label="Buscar materia"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          disabled={!canConfirmVisible}
          onClick={() =>
            onChange(
              confirmReviewed(options, new Set(visible.map((o) => o.id))),
            )
          }
        >
          Confirmar revisión de opciones completas visibles
        </button>
        <button onClick={() => onEdit(blankOption())}>+ Opción manual</button>
        <button
          disabled={!options.length}
          onClick={() =>
            download(
              "opciones-revisables.json",
              JSON.stringify(options, null, 2),
            )
          }
        >
          Exportar datos
        </button>
      </div>
      {options.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => {
                const errors = errorsById.get(o.id)!;
                return (
                  <tr key={o.id}>
                    <td>
                      <span className={o.reviewed ? "tag good" : "tag"}>
                        {o.reviewed ? "Revisada" : "Por revisar"}
                      </span>
                      <small>
                        {o.sources
                          .map((s) => `${s.document} · p. ${s.page}`)
                          .join("; ")}
                      </small>
                      <small>
                        {o.period} · {o.campus}
                      </small>
                    </td>
                    <td>
                      <b>{o.name}</b>
                      <small>{o.code}</small>
                    </td>
                    <td>
                      <b>{o.registration}</b>
                      <small>{o.group}</small>
                      {o.labVariant && (
                        <span className="tag good">
                          Laboratorio {o.labVariant}
                        </span>
                      )}
                    </td>
                    <td>
                      {o.sessions.map((s, i) => (
                        <small key={i}>
                          {days[s.day]} {clock(s.start)}–{clock(s.end)} ·{" "}
                          {sessionLabel(s.kind)} ·{" "}
                          {s.teacher || "Profesor pendiente"} · Aula{" "}
                          {s.room || "pendiente"}
                        </small>
                      ))}
                      {!!errors.length && (
                        <p className="warning">{errors.join("; ")}</p>
                      )}
                      {!!o.warnings.length && (
                        <details>
                          <summary>Advertencias ({o.warnings.length})</summary>
                          {o.warnings.map((w, i) => (
                            <p key={i}>{w}</p>
                          ))}
                        </details>
                      )}
                    </td>
                    <td className="row-actions">
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={o.reviewed}
                          disabled={!!errors.length}
                          onChange={(e) => setReviewed(o.id, e.target.checked)}
                        />
                        Confirmo revisión
                      </label>
                      <button onClick={() => onEdit(o)}>Corregir</button>
                      <button
                        onClick={() =>
                          onEdit({
                            ...o,
                            id: crypto.randomUUID(),
                            reviewed: false,
                          })
                        }
                      >
                        Crear alternativa corregida
                      </button>
                      <button className="danger" onClick={() => remove(o)}>
                        Eliminar opción
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!options.length && (
        <div className="empty">
          <p>Todavía no hay datos. Carga un PDF o añade una opción manual.</p>
          <button onClick={onUpload}>Cargar documentos</button>
        </div>
      )}
      <button className="primary" onClick={onContinue}>
        Elegir materias →
      </button>
    </section>
  );
}
