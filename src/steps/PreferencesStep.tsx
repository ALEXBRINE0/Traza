import { clock, days, defaults, type Preferences } from "../model";
import { TimeInput } from "../TimeInput";

const MAX_TRANSFER_MINUTES = 180;

export function PreferencesStep({
  prefs,
  canGenerate,
  onPatch,
  onGenerate,
}: {
  prefs: Preferences;
  canGenerate: boolean;
  onPatch: (patch: Partial<Preferences>) => void;
  onGenerate: () => void;
}) {
  const toggleDay = (day: number) =>
    onPatch({
      freeDays: prefs.freeDays.includes(day)
        ? prefs.freeDays.filter((d) => d !== day)
        : [...prefs.freeDays, day],
    });

  return (
    <section>
      <p className="eyebrow">PASO 04</p>
      <h1>Un horario a tu ritmo.</h1>
      <p>
        Por defecto son preferencias de ordenamiento. Solo las casillas
        explícitas las convierten en restricciones obligatorias. Puedes borrar
        una hora para dejarla sin preferencia; un límite obligatorio solo aplica
        a las horas indicadas.
      </p>
      <div className="form-grid">
        <label>
          Entrada preferida
          <TimeInput
            aria-label="Entrada preferida"
            value={prefs.entry}
            onValue={(value) => onPatch({ entry: value })}
          />
          <small>
            {prefs.entry === null ? "Sin preferencia" : clock(prefs.entry)}
          </small>
        </label>
        <label>
          Salida preferida
          <TimeInput
            aria-label="Salida preferida"
            value={prefs.exit}
            onValue={(value) => onPatch({ exit: value })}
          />
          <small>
            {prefs.exit === null ? "Sin preferencia" : clock(prefs.exit)}
          </small>
        </label>
        <label>
          Jornada preferida
          <select
            value={prefs.shift}
            onChange={(e) =>
              onPatch({ shift: e.target.value as Preferences["shift"] })
            }
          >
            <option value="any">Sin preferencia</option>
            <option value="morning">Mañana (antes de 12:00 PM)</option>
            <option value="afternoon">Tarde (12:00 PM–6:00 PM)</option>
            <option value="evening">Noche (desde 6:00 PM)</option>
          </select>
        </label>
        <label>
          Traslado mínimo obligatorio (minutos)
          <input
            type="number"
            min="0"
            max={MAX_TRANSFER_MINUTES}
            value={prefs.transfer}
            onChange={(e) =>
              onPatch({
                transfer: Math.min(
                  MAX_TRANSFER_MINUTES,
                  Math.max(0, Math.floor(Number(e.target.value))),
                ),
              })
            }
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={prefs.hardTime}
          onChange={(e) => onPatch({ hardTime: e.target.checked })}
        />
        Entrada y salida como límites obligatorios
      </label>
      <h3>Días que prefiero libres</h3>
      <div className="day-pills">
        {days.map((d, i) => (
          <label key={d}>
            <input
              type="checkbox"
              checked={prefs.freeDays.includes(i)}
              onChange={() => toggleDay(i)}
            />
            {d}
          </label>
        ))}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={prefs.hardDays}
          onChange={(e) => onPatch({ hardDays: e.target.checked })}
        />
        Días libres como restricción obligatoria
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={prefs.compact}
          onChange={(e) => onPatch({ compact: e.target.checked })}
        />
        Minimizar horas muertas; desempatar favoreciendo intervalos cercanos a 5
        minutos
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={prefs.fewerDays}
          onChange={(e) => onPatch({ fewerDays: e.target.checked })}
        />
        Preferir menos días de asistencia
      </label>
      <div className="notice">
        No se añade margen por defecto. 10:00 AM–12:00 PM puede seguir a 8:00
        AM–10:00 AM. Un traslado mayor que cero sí excluye parejas con menos
        tiempo entre clases.
      </div>
      <div className="toolbar">
        <button
          className="primary"
          disabled={!canGenerate}
          onClick={onGenerate}
        >
          Generar combinaciones reales →
        </button>
        <button onClick={() => onPatch(structuredClone(defaults))}>
          Restablecer preferencias horarias
        </button>
      </div>
    </section>
  );
}
