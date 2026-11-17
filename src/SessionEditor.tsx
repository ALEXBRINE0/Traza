import { TimeInput } from "./TimeInput";
import { type Session, days } from "./model";
export function SessionEditor({
  text,
  onChange,
}: {
  text: string;
  onChange: (s: string) => void;
}) {
  let sessions: Session[] = [];
  let invalid = false;
  try {
    const a = JSON.parse(text);
    if (!Array.isArray(a) || a.some((s) => !s || typeof s !== "object"))
      invalid = true;
    else sessions = a;
  } catch {
    invalid = true;
  }
  function update(index: number, patch: Partial<Session>) {
    onChange(
      JSON.stringify(
        sessions.map((s, i) => (i === index ? { ...s, ...patch } : s)),
        null,
        2,
      ),
    );
  }
  return (
    <div>
      <h3>Sesiones de la opción</h3>
      <p>
        Incluye cada bloque de teoría y laboratorio obligatorio. Conserva las
        pausas reales entre bloques.
      </p>
      {invalid ? (
        <p className="warning">
          JSON inválido: corrige los datos en el editor avanzado.
        </p>
      ) : (
        <>
          <div className="session-list">
            {sessions.map((s, i) => (
              <div className="session-row" key={i}>
                <label>
                  Día
                  <select
                    value={s.day}
                    onChange={(e) => update(i, { day: Number(e.target.value) })}
                  >
                    {days.map((d, j) => (
                      <option key={d} value={j}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Inicio
                  <TimeInput
                    value={Number.isFinite(s.start) ? s.start : null}
                    onValue={(value) =>
                      update(i, { start: value ?? Number.NaN })
                    }
                  />
                </label>
                <label>
                  Final
                  <TimeInput
                    value={Number.isFinite(s.end) ? s.end : null}
                    onValue={(value) => update(i, { end: value ?? Number.NaN })}
                  />
                </label>
                <label>
                  Componente
                  <input
                    value={s.kind || ""}
                    onChange={(e) => update(i, { kind: e.target.value })}
                  />
                </label>
                <label>
                  Profesor
                  <input
                    value={s.teacher || ""}
                    onChange={(e) => update(i, { teacher: e.target.value })}
                  />
                </label>
                <label>
                  Aula
                  <input
                    value={s.room || ""}
                    onChange={(e) => update(i, { room: e.target.value })}
                  />
                </label>
                <button
                  aria-label={`Eliminar sesión ${i + 1}`}
                  onClick={() =>
                    onChange(
                      JSON.stringify(
                        sessions.filter((_, j) => i !== j),
                        null,
                        2,
                      ),
                    )
                  }
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() =>
              onChange(
                JSON.stringify(
                  [
                    ...sessions,
                    {
                      day: 0,
                      start: 480,
                      end: 525,
                      kind: "T",
                      teacher: "",
                      room: "",
                    },
                  ],
                  null,
                  2,
                ),
              )
            }
          >
            + Añadir sesión (revisar día y horas)
          </button>
        </>
      )}
      <details>
        <summary>Editor JSON avanzado</summary>
        <label>
          Sesiones semanales en JSON
          <textarea
            rows={12}
            value={text}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      </details>
    </div>
  );
}
