import { useState, useEffect, useRef } from "react";
import { type Request, type Result } from "./engine";
import { type Relaxation, type Scenario } from "./alternatives";
import { Calendar } from "./Calendar";
export function Alternatives({
  request,
  maximum,
  complete,
}: {
  request: Request;
  maximum: number;
  complete: boolean;
}) {
  const [allowed, setAllowed] = useState<Relaxation>({
    teachers: false,
    groups: false,
    time: false,
    days: false,
  });
  const [state, setState] = useState("Sin análisis"),
    [found, setFound] = useState<{ scenario: Scenario; best: Result }[]>([]),
    [checked, setChecked] = useState(0);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function start() {
    worker.current?.terminate();
    setFound([]);
    setChecked(0);
    setState("En proceso");
    const w = new Worker(new URL("./alternatives.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onmessage = (e) => {
      const d = e.data;
      if (d.type === "done") {
        setState("Análisis de cambios individuales completado");
        w.terminate();
      } else {
        setChecked(d.index);
        if (d.best && d.best.count > maximum)
          setFound((f) => [...f, { scenario: d.scenario, best: d.best }]);
      }
    };
    w.onerror = () => {
      setState(
        "Interrumpido por un error: no se comprobaron todos los cambios",
      );
      w.terminate();
    };
    w.postMessage({ request, allowed });
  }
  return (
    <div className="course">
      <h3>Buscar cambios concretos que permitan más materias</h3>
      <p>
        Autoriza qué condiciones se pueden variar para este diagnóstico. Cada
        escenario cambia una condición y conserva las demás, incluidas las
        materias indispensables, períodos y traslado. El horario original
        permanece intacto.
      </p>
      {(["teachers", "groups", "time", "days"] as const).map((k) => (
        <label className="check" key={k}>
          <input
            type="checkbox"
            disabled={state === "En proceso"}
            checked={allowed[k]}
            onChange={(e) =>
              setAllowed((a) => ({ ...a, [k]: e.target.checked }))
            }
          />
          {
            {
              teachers:
                "Analizar cambios de profesores obligatorios o excluidos",
              groups: "Analizar cambios de grupos obligatorios o excluidos",
              time: "Analizar entrada y salida flexibles",
              days: "Analizar un día libre como día permitido",
            }[k]
          }
        </label>
      ))}
      <button
        disabled={
          !complete ||
          state === "En proceso" ||
          !Object.values(allowed).some(Boolean)
        }
        onClick={start}
      >
        Verificar alternativas con el motor exacto
      </button>
      {state === "En proceso" && (
        <button
          onClick={() => {
            worker.current?.terminate();
            setState("Interrumpido: análisis incompleto");
          }}
        >
          Cancelar diagnóstico
        </button>
      )}
      <p role="status">
        {state} · {checked} escenarios comprobados
      </p>
      {found.map(({ scenario, best }, i) => {
        const os = best.ids.map((id) =>
          scenario.request.options.find((o) => o.id === id)!,
        );
        return (
          <details key={i}>
            <summary>
              {scenario.label}: se verificaron {best.count}/
              {request.choices.length} materias (antes {maximum})
            </summary>
            <p>
              Propuesta verificada; requiere aceptar el cambio indicado antes de
              usarla. No demuestra que sea el único cambio posible.
            </p>
            <Calendar options={os} />
            <p>
              {os
                .map(
                  (o) => `${o.name} · ${o.group} · Codhora ${o.registration}`,
                )
                .join(" / ")}
            </p>
          </details>
        );
      })}
      {state === "Análisis de cambios individuales completado" &&
        !found.length && (
          <p>
            No se comprobó una mejora con los cambios individuales autorizados.
            Esto no descarta mejoras que requieran varios cambios simultáneos o
            nuevas opciones.
          </p>
        )}
    </div>
  );
}
