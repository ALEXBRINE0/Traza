import { useState } from "react";
import { clock, days } from "../model";
import { conflicts, diagnose, type Request } from "../engine";
import { Alternatives } from "../AlternativePanel";

export function DiagnosisStep({
  run,
  complete,
  total,
  max,
  baseline,
  onReviseConstraints,
  onChooseCourses,
}: {
  run: Request | null;
  complete: boolean;
  total: number;
  max: number;
  baseline: number | null;
  onReviseConstraints: (baseline: number) => void;
  onChooseCourses: () => void;
}) {
  return (
    <section>
      <p className="eyebrow">PASO 07 · EVIDENCIA, NO SUPOSICIONES</p>
      <h1>¿Por qué no puedo matricular estas materias?</h1>
      {run ? (
        <>
          <div className="notice">
            {complete
              ? `Máximo comprobado: ${max} de ${run.choices.length} materias bajo las restricciones actuales. ${total === 0 ? "No hay una combinación no vacía que cumpla todas las condiciones, incluidas las indispensables." : ""}`
              : "La búsqueda no está completa. No se puede demostrar todavía el máximo ni la imposibilidad global."}
          </div>
          {diagnose(run).map((m, i) => (
            <p className="warning" key={i}>
              {m}
            </p>
          ))}
          <p>
            Una pareja conflictiva de grupos no demuestra que dos asignaturas
            sean imposibles usando todas sus alternativas. La imposibilidad
            global solo se concluye cuando termina la búsqueda.
          </p>
          <Alternatives
            key={JSON.stringify(run)}
            request={run}
            maximum={max}
            complete={complete}
          />
          <h2>Revisar parejas concretas</h2>
          <ConflictInspector request={run} />
          <h2>Probar un cambio autorizado</h2>
          <p>
            Para verificar una alternativa, conserva el máximo actual y cambia
            únicamente la restricción que quieras relajar en Materias o
            Preferencias. Genera otra búsqueda completa. No se relaja ninguna
            condición automáticamente.
          </p>
          <button disabled={!complete} onClick={() => onReviseConstraints(max)}>
            Conservar máximo y revisar restricciones
          </button>
          {baseline !== null && complete && (
            <p className="notice">
              Comparación de búsquedas completas: máximo anterior {baseline};
              máximo actual {max}. Abre una combinación actual para comprobar
              sus grupos, profesores y sesiones. Esta comparación no prueba que
              el cambio sea mínimo.
            </p>
          )}
          <p>
            Las opciones de las combinaciones de máxima cantidad en el
            explorador son alternativas verificadas bajo las condiciones de esta
            búsqueda.
          </p>
        </>
      ) : (
        <div className="empty">
          <p>
            Ejecuta una búsqueda con tus datos revisados para obtener un
            diagnóstico.
          </p>
          <button onClick={onChooseCourses}>Elegir materias</button>
        </div>
      )}
    </section>
  );
}

function ConflictInspector({ request }: { request: Request }) {
  const [firstId, setFirstId] = useState(""),
    [secondId, setSecondId] = useState("");
  const candidates = request.options.filter((o) =>
    request.choices.some((c) => c.code === o.code),
  );
  const first = candidates.find((o) => o.id === firstId),
    second = candidates.find((o) => o.id === secondId);
  const clashes =
    first && second
      ? conflicts(first, second, request.preferences.transfer)
      : [];
  const selectors: [string, (id: string) => void][] = [
    [firstId, setFirstId],
    [secondId, setSecondId],
  ];
  return (
    <>
      <div className="form-grid">
        {selectors.map(([value, setValue], i) => (
          <label key={i}>
            Opción {i + 1}
            <select value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Seleccionar</option>
              {candidates.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {o.group} · {o.registration} · {o.teacher}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {first && second && (
        <>
          {first.code === second.code && (
            <p>Son alternativas de la misma asignatura: solo se elige una.</p>
          )}
          {first.period !== second.period && (
            <p className="warning">Períodos incompatibles.</p>
          )}
          {clashes.map(({ a, b }, i) => (
            <p key={i} className="warning">
              {days[a.day]}: {first.name} ({first.group}) {clock(a.start)}–
              {clock(a.end)} {a.kind} y {second.name} ({second.group}){" "}
              {clock(b.start)}–{clock(b.end)} {b.kind}:{" "}
              {a.start < b.end && b.start < a.end
                ? "superposición temporal"
                : "traslado insuficiente"}
              .
            </p>
          ))}
          {!clashes.length && (
            <p>
              No hay choques temporales entre estas dos opciones. Esto no
              verifica el resto del horario.
            </p>
          )}
        </>
      )}
    </>
  );
}
