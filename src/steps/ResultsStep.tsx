import { clock, type Option } from "../model";
import { type Request, type Result } from "../engine";
import { type SearchState } from "../search-controller";

export const PAGE_SIZE = 20;
export type SortMode = "preferences" | "entry" | "idle";
type SearchStatus = SearchState["status"];

const statusLabel: Record<SearchStatus, string> = {
  running: "En proceso",
  complete: "Completada",
  incomplete: "Incompleta",
  idle: "Sin búsqueda",
};

const statusExplanation: Record<SearchStatus, string> = {
  running:
    "Explorando. Aún no se conocen todas las soluciones; el orden de la lista puede cambiar.",
  complete:
    "Búsqueda exhaustiva completada: todas las combinaciones no vacías del conjunto revisado y permitido están disponibles.",
  incomplete:
    "Búsqueda interrumpida. Los resultados guardados son válidos, pero no representan todas las combinaciones.",
  idle: "Selecciona materias y genera una búsqueda.",
};

function missingLabel(missing: number) {
  if (missing === 0) return "Todas las materias";
  if (missing === 1) return "Una materia menos";
  if (missing === 2) return "Dos materias menos";
  return `${missing} materias menos`;
}

export function ResultsStep({
  run,
  status,
  total,
  max,
  nodes,
  selectedCount,
  results,
  page,
  category,
  query,
  sortMode,
  onCancel,
  onPage,
  onCategory,
  onQuery,
  onSort,
  onOpen,
  onDiagnose,
}: {
  run: Request | null;
  status: SearchStatus;
  total: number;
  max: number;
  nodes: number;
  selectedCount: number;
  results: Result[];
  page: number;
  category: number | null;
  query: string;
  sortMode: SortMode;
  onCancel: () => void;
  onPage: (page: number) => void;
  onCategory: (category: number | null) => void;
  onQuery: (query: string) => void;
  onSort: (mode: SortMode) => void;
  onOpen: (result: Result) => void;
  onDiagnose: () => void;
}) {
  const courseCount = run?.choices.length || 0;
  const optionById = new Map(run?.options.map((o) => [o.id, o]));
  const resolve = (r: Result) =>
    r.ids.map((id) => optionById.get(id)).filter((o): o is Option => !!o);

  return (
    <section>
      <p className="eyebrow">PASO 05 · EXPLORACIÓN EXACTA</p>
      <h1>Combinaciones de matrícula encontradas</h1>
      <div className="stats">
        <article>
          <b>{total.toLocaleString()}</b>
          <span>combinaciones guardadas</span>
        </article>
        <article>
          <b>
            {max}/{courseCount || selectedCount}
          </b>
          <span>
            {status === "complete"
              ? "máximo verificado"
              : "mejor encontrado hasta ahora"}
          </span>
        </article>
        <article className={`status-${status}`}>
          <b>{statusLabel[status]}</b>
          <span>{nodes.toLocaleString()} nodos explorados</span>
        </article>
      </div>
      <p aria-live="polite">{statusExplanation[status]}</p>
      {status === "running" && (
        <button onClick={onCancel}>Cancelar búsqueda</button>
      )}
      <div className="toolbar">
        <select
          aria-label="Cantidad de materias"
          value={category ?? ""}
          onChange={(e) =>
            onCategory(e.target.value === "" ? null : Number(e.target.value))
          }
        >
          <option value="">Todas las combinaciones</option>
          {Array.from({ length: courseCount }, (_, missing) => {
            const n = courseCount - missing;
            return (
              <option value={n} key={n}>
                {missingLabel(missing)} ({n})
              </option>
            );
          })}
        </select>
        <select
          aria-label="Ordenar combinaciones"
          value={sortMode}
          onChange={(e) => onSort(e.target.value as SortMode)}
        >
          <option value="preferences">Preferencias configuradas</option>
          <option value="entry">Entrada más temprana</option>
          <option value="idle">Menos horas muertas</option>
        </select>
        <input
          aria-label="Buscar resultados"
          placeholder="Buscar materia, profesor, grupo o código"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      <p className="muted">
        Siempre primero: más materias → prioridad de profesores → grupos. Orden
        secundario predeterminado: horario → horas muertas → días (según
        preferencias).
      </p>
      {results.map((r, i) => {
        const options = resolve(r);
        return (
          <article className="result" key={r.ids.join()}>
            <div>
              <span className="eyebrow">OPCIÓN {page * PAGE_SIZE + i + 1}</span>
              <h3>
                {r.count} de {courseCount} materias{" "}
                <span className="tag good">Cero conflictos verificados</span>
              </h3>
              <p>
                {clock(r.earliest)}–{clock(r.latest)} · {r.attendance} días ·{" "}
                {7 - r.attendance} días libres · {r.idle} min libres
              </p>
              <p>{options.map((o) => o.name).join(" · ")}</p>
              <small>
                {options
                  .map(
                    (o) =>
                      `${o.code} · ${o.group}${o.labVariant ? ` · Lab. ${o.labVariant}` : ""} · Codhora ${o.registration}`,
                  )
                  .join(" / ")}
                <br />
                Profesores preferidos incluidos: {r.preferredCount} · Puntuación
                de prioridad: {r.teacherScore} · Indispensables cumplidas
              </small>
            </div>
            <button className="primary" onClick={() => onOpen(r)}>
              Ver horario →
            </button>
          </article>
        );
      })}
      {!results.length && (
        <p className="empty">
          No hay combinaciones en esta vista.
          {status === "complete" &&
            " Consulta el diagnóstico para revisar las restricciones."}
        </p>
      )}
      <div className="toolbar">
        <button disabled={!page} onClick={() => onPage(page - 1)}>
          ← Anterior
        </button>
        <span>
          Página {page + 1} · bloques de {PAGE_SIZE}
        </span>
        <button
          disabled={results.length < PAGE_SIZE}
          onClick={() => onPage(page + 1)}
        >
          Siguiente →
        </button>
        <button onClick={onDiagnose}>
          ¿Por qué no puedo matricular estas materias?
        </button>
      </div>
    </section>
  );
}
