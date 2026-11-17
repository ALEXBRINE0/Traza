import { useState } from "react";
import { type Option } from "./model";
import { type Request } from "./engine";
import { makeFavorite, writeFavorite } from "./favorites";
export function FavoriteSave({
  options,
  request,
  onOpen,
}: {
  options: Option[];
  request: Request;
  onOpen: () => void;
}) {
  const [name, setName] = useState(""),
    [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle"),
    [error, setError] = useState("");
  return (
    <div className="save-card">
      <div>
        <p className="eyebrow">ESTE HORARIO ES PARA TI</p>
        <h2>Guárdalo para el día de matrícula</h2>
        <p>
          Vuelve a él cuando quieras. Si un grupo se queda sin cupo, busca un
          reemplazo sin cambiar las demás materias.
        </p>
      </div>
      <div className="save-actions">
        <label>
          Nombre del favorito (opcional)
          <input
            disabled={state === "saving"}
            maxLength={120}
            value={name}
            placeholder="Mi primera opción"
            onChange={(e) => {
              setName(e.target.value);
              setState("idle");
            }}
          />
        </label>
        <button
          className={state === "saved" ? "saved-button" : "primary"}
          disabled={state === "saving" || state === "saved"}
          onClick={async () => {
            setState("saving");
            setError("");
            try {
              await writeFavorite(
                makeFavorite(
                  name ||
                    `Plan ${new Date().toLocaleString()} · ${options.length} materias`,
                  options,
                  request,
                ),
              );
              setState("saved");
            } catch (e) {
              setState("error");
              setError(String(e));
            }
          }}
        >
          {state === "saving"
            ? "Guardando en tu dispositivo…"
            : state === "saved"
              ? "✓ Guardado en favoritos"
              : "★ Guardar como favorito"}
        </button>
      </div>
      <div className="save-feedback" role="status" aria-live="polite">
        {state === "saved" && (
          <div className="success-banner">
            <div>
              <strong>Tu horario ya está guardado</strong>
              <p>
                Lo encontrarás en Mis favoritos al volver a abrir esta web en
                este navegador.
              </p>
            </div>
            <button onClick={onOpen}>Ver mis favoritos →</button>
          </div>
        )}
        {state === "error" && (
          <p className="warning">
            No se pudo guardar: {error}. Intenta de nuevo o descarga un resumen.
          </p>
        )}
      </div>
    </div>
  );
}
