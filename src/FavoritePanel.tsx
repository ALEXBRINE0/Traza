import { useEffect, useState } from "react";
import {
  type Favorite,
  readFavorites,
  writeFavorite,
  removeFavorite,
  replacementRequest,
  registrationKey,
  changedCodes,
  makeFavorite,
  restoreFavorite,
} from "./favorites";
import { type Option, clock, days, sessionLabel } from "./model";
import { type Result } from "./engine";
import { Calendar } from "./Calendar";
import { useScheduleSearch } from "./use-schedule-search";
import { resultPage } from "./store";
export function downloadLocal(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Codes({ options }: { options: Option[] }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Materia</th>
              <th>Grupo / laboratorio</th>
              <th>Codhora</th>
              <th>Profesor y sesiones</th>
            </tr>
          </thead>
          <tbody>
            {options.map((o) => (
              <tr key={o.id}>
                <td>
                  {o.name} ({o.code})
                </td>
                <td>
                  {o.group} {o.labVariant && `· Lab ${o.labVariant}`}
                </td>
                <td>
                  <b>{o.registration}</b>
                </td>
                <td>
                  {o.teacher}
                  <br />
                  {o.sessions
                    .map(
                      (s) =>
                        `${days[s.day]} ${clock(s.start)}–${clock(s.end)} ${sessionLabel(s.kind)}`,
                    )
                    .join("; ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => {
          navigator.clipboard
            .writeText(options.map((o) => o.registration).join("\n"))
            .then(
              () => setMessage("Códigos copiados"),
              () =>
                setMessage(
                  "No se pudo copiar; selecciona los códigos de la tabla.",
                ),
            );
        }}
      >
        Copiar códigos del plan
      </button>
      <p role="status">{message}</p>
    </>
  );
}
export function FavoritePanel() {
  const [favorites, setFavorites] = useState<Favorite[]>([]),
    [favorite, setFavorite] = useState<Favorite | null>(null),
    [affected, setAffected] = useState<string[]>([]),
    [targets, setTargets] = useState<string[]>([]),
    [error, setError] = useState(""),
    [page, setPage] = useState(0),
    [results, setResults] = useState<Result[]>([]),
    [preview, setPreview] = useState<Option[] | null>(null),
    [saving, setSaving] = useState(false);
  const search = useScheduleSearch();
  async function refresh() {
    try {
      setFavorites(await readFavorites());
    } catch (e) {
      setError(`No se pudieron leer los favoritos locales: ${String(e)}`);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    let live = true;
    if (!search.id || !search.request) {
      setResults([]);
      return;
    }
    const names = new Map(search.request.options.map((o) => [o.id, o.name]));
    resultPage(page * 20, null, "", names, "preferences", search.id).then(
      (r) => {
        if (live) setResults(r);
      },
      (e) => {
        if (live) setError(String(e));
      },
    );
    return () => {
      live = false;
    };
  }, [search.id, search.revision, page]);
  function reset() {
    search.controller.invalidate();
    setPage(0);
    setResults([]);
    setPreview(null);
    setError("");
  }
  function open(f: Favorite) {
    reset();
    setFavorite(f);
    const cs = f.selected
      .filter((o) => f.unavailable.includes(registrationKey(o)))
      .map((o) => o.code);
    setAffected(cs);
    setTargets(cs);
  }
  async function save(f: Favorite) {
    setSaving(true);
    try {
      await writeFavorite(f);
      setFavorite(f);
      await refresh();
      setError("Plan guardado en este navegador.");
      return true;
    } catch (e) {
      setError(
        `No se pudo guardar: ${String(e)}. El plan anterior se conserva.`,
      );
      return false;
    } finally {
      setSaving(false);
    }
  }
  const shown = preview ?? favorite?.selected ?? [];
  return (
    <section className="favorites-page">
      <p className="eyebrow">TU PLAN, SIEMPRE A MANO</p>
      <h1>Mis favoritos</h1>
      <p className="lead">
        Guarda lo que te gusta. Ajusta solo lo que necesitas.
      </p>
      <details className="local-info">
        <summary>¿Dónde se guardan mis horarios?</summary>
        <p>
          En este navegador y dispositivo, incluso al cerrar la página. Los PDFs
          no se guardan. Borrar los datos del sitio elimina tus favoritos;
          puedes descargar un respaldo. Revisa siempre el período y los cupos en
          el sistema oficial.
        </p>
      </details>
      <details className="local-info">
        <summary>Restaurar un horario desde un respaldo</summary>
        <label>
          Restaurar un respaldo local
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const input = e.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              try {
                if (file.size > 10 * 1024 * 1024)
                  throw Error("El respaldo supera 10 MB");
                const restored = restoreFavorite(JSON.parse(await file.text()));
                if (await save(restored)) open(restored);
              } catch (err) {
                setError(String(err));
              } finally {
                input.value = "";
              }
            }}
          />
        </label>
      </details>
      <p role="status">{error || search.error}</p>
      {error === "Plan guardado en este navegador." && (
        <div className="save-toast" role="status">
          <strong>✓ Cambios guardados</strong>
          <span>Tu favorito ya está actualizado en este navegador.</span>
          <button aria-label="Cerrar confirmación" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}
      <div className="favorite-list">
        {favorites.map((f) => (
          <button
            className={
              favorite?.id === f.id ? "favorite-tile selected" : "favorite-tile"
            }
            key={f.id}
            onClick={() => open(f)}
          >
            <span className="eyebrow">HORARIO GUARDADO</span>
            <strong>{f.name}</strong>
            <span>
              {f.selected.length} materias · {f.selected[0]?.period}
            </span>
            <span className="tile-action">Abrir mi plan →</span>
          </button>
        ))}
      </div>
      {!favorites.length && (
        <p>Abre un horario y pulsa «Guardar como favorito».</p>
      )}
      {favorite && (
        <>
          <h2>{favorite.name}</h2>
          <p>
            Guardado: {new Date(favorite.savedAt).toLocaleString()} ·{" "}
            {favorite.selected[0]?.period}
          </p>
          <div className="toolbar">
            <button
              onClick={() => downloadLocal("respaldo-favorito.json", favorite)}
            >
              Descargar respaldo
            </button>
            <button
              disabled={saving}
              onClick={async () => {
                try {
                  await removeFavorite(favorite.id);
                  reset();
                  setFavorite(null);
                  await refresh();
                } catch (e) {
                  setError(String(e));
                }
              }}
            >
              Quitar favorito
            </button>
          </div>
          <button
            disabled={saving}
            onClick={async () => {
              reset();
              if (await save({ ...favorite, unavailable: [] })) {
                setAffected([]);
                setTargets([]);
              }
            }}
          >
            Restablecer códigos marcados sin cupo
          </button>
          <h3>1. Marca las materias que se quedaron sin cupo</h3>
          <p>
            Esta es tu indicación, no una consulta de cupos. Todas las materias
            sin marcar quedan fijas con exactamente su profesor, Codhora y
            laboratorio. Las restricciones obligatorias guardadas siguen
            vigentes.
          </p>
          {favorite.selected.map((o) => (
            <label className="check" key={o.code}>
              <input
                type="checkbox"
                checked={affected.includes(o.code)}
                onChange={() => {
                  reset();
                  const next = affected.includes(o.code)
                    ? affected.filter((c) => c !== o.code)
                    : [...affected, o.code];
                  setAffected(next);
                  setTargets(next);
                }}
              />
              {o.name} · {o.registration} · {o.group}
            </label>
          ))}
          <details>
            <summary>Buscar otras materias en los espacios liberados</summary>
            <p>
              Por defecto se buscan otros grupos de las mismas materias. Puedes
              elegir otras de la oferta guardada. Todas las elegidas aquí serán
              obligatorias.
            </p>
            {[
              ...new Map(
                favorite.request.options.map((o) => [o.code, o]),
              ).values(),
            ]
              .filter(
                (o) =>
                  !favorite.selected.some(
                    (s) => s.code === o.code && !affected.includes(s.code),
                  ),
              )
              .map((o) => (
                <label className="check" key={o.code}>
                  <input
                    type="checkbox"
                    checked={targets.includes(o.code)}
                    onChange={() => {
                      reset();
                      setTargets((t) =>
                        t.includes(o.code)
                          ? t.filter((c) => c !== o.code)
                          : [...t, o.code],
                      );
                    }}
                  />
                  {o.name} ({o.code})
                </label>
              ))}
          </details>
          <p className="selection-summary">
            {affected.length
              ? `${affected.length} por reemplazar · ${favorite.selected.length - affected.length} materias se mantendrán exactamente iguales`
              : "Las materias que no marques conservarán su código, profesor y laboratorio."}
          </p>
          <p className="muted">
            Ordenamos los reemplazos según tus profesores, grupos y horarios
            preferidos guardados. Las restricciones obligatorias siguen
            vigentes. Una preferencia flexible no elimina alternativas
            compatibles.
          </p>
          <button
            className="primary"
            disabled={!affected.length || saving}
            onClick={async () => {
              reset();
              setSaving(true);
              try {
                const next = {
                  ...favorite,
                  unavailable: [
                    ...new Set([
                      ...favorite.unavailable,
                      ...favorite.selected
                        .filter((o) => affected.includes(o.code))
                        .map(registrationKey),
                    ]),
                  ],
                };
                const request = replacementRequest(next, affected, targets);
                await writeFavorite(next);
                setFavorite(next);
                await refresh();
                await search.controller.start(request);
              } catch (e) {
                setError(String(e));
              } finally {
                setSaving(false);
              }
            }}
          >
            Buscar reemplazos sin cambiar las demás
          </button>
          <p aria-live="polite">
            {search.status === "running"
              ? "Búsqueda en proceso"
              : search.status === "complete"
                ? "Búsqueda exhaustiva completada"
                : search.status === "incomplete"
                  ? "Búsqueda incompleta"
                  : ""}{" "}
            {search.total} reemplazos encontrados
          </p>
          {search.status === "running" && (
            <button onClick={search.controller.cancel}>
              Cancelar reemplazos
            </button>
          )}
          {search.status === "complete" && !search.total && (
            <p className="warning">
              No hay reemplazo completo en la oferta guardada manteniendo las
              materias fijas y las restricciones actuales. No se ha cambiado
              ninguna de tus materias.
            </p>
          )}
          {(search.request ? results : []).map((result, i) => {
            const os = result.ids.map((id) =>
              search.request!.options.find((o) => o.id === id)!,
            );
            return (
              <article className="result" key={result.ids.join()}>
                <div>
                  <h3>
                    Reemplazo {page * 20 + i + 1} · {os.length} materias
                  </h3>
                  <p>
                    Solo cambia:{" "}
                    {changedCodes(favorite.selected, os)
                      .map(
                        (o) =>
                          `${o.name}: ${o.registration} · ${o.teacher}${o.labVariant ? ` · Lab ${o.labVariant}` : ""}`,
                      )
                      .join("; ")}
                  </p>
                  <p className="replacement-metrics">
                    <span>{result.preferredCount} profesores preferidos</span>
                    <span>
                      {result.teacherScore} puntos de prioridad docente
                    </span>
                    <span>
                      {clock(result.earliest)}–{clock(result.latest)}
                    </span>
                    <span>
                      {Math.floor(result.idle / 60)} h {result.idle % 60} min
                      libres
                    </span>
                  </p>
                </div>
                <button onClick={() => setPreview(os)}>Ver reemplazo</button>
              </article>
            );
          })}
          {search.total > 0 && (
            <div className="toolbar">
              <button disabled={!page} onClick={() => setPage((p) => p - 1)}>
                Anteriores
              </button>
              <span>Página {page + 1}</span>
              <button
                disabled={(page + 1) * 20 >= search.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguientes
              </button>
            </div>
          )}
          <h2>{preview ? "Vista previa del reemplazo" : "Tu plan guardado"}</h2>
          {preview && (
            <div className="toolbar">
              <button onClick={() => setPreview(null)}>
                Volver al plan guardado
              </button>
              <button
                disabled={saving}
                onClick={async () => {
                  try {
                    const f = makeFavorite(
                      favorite.name,
                      preview,
                      favorite.request,
                    );
                    f.id = favorite.id;
                    f.unavailable = [...favorite.unavailable];
                    if (await save(f)) {
                      setPreview(null);
                      setAffected([]);
                      setTargets([]);
                      search.controller.invalidate();
                    }
                  } catch (e) {
                    setError(String(e));
                  }
                }}
              >
                Usar y guardar este reemplazo
              </button>
            </div>
          )}
          <Codes options={shown} />
          <Calendar
            key={"calendar-" + shown.map((o) => o.id).join()}
            options={shown}
          />
        </>
      )}
    </section>
  );
}
