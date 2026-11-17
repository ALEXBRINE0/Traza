export function PreferencePicker({
  label,
  available,
  value,
  onChange,
  ranked = true,
}: {
  label: string;
  available: string[];
  value: string[];
  onChange: (v: string[]) => void;
  ranked?: boolean;
}) {
  function move(index: number, delta: number) {
    const next = [...value];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  }
  return (
    <fieldset className="picker">
      <legend>{label}</legend>
      <label>
        Añadir de la lista
        <select
          aria-label={`Añadir: ${label}`}
          value=""
          onChange={(e) => {
            if (e.target.value) onChange([...value, e.target.value]);
          }}
        >
          <option value="">Seleccionar…</option>
          {available
            .filter((t) => !value.includes(t))
            .map((t) => (
              <option key={t}>{t}</option>
            ))}
        </select>
      </label>
      {value.map((t, i) => (
        <div className="rank" key={t}>
          <span>
            {ranked ? `${i + 1}. ` : ""}
            {t}
          </span>
          {ranked && (
            <>
              <button
                aria-label={`Subir prioridad de ${t}`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                ↑
              </button>
              <button
                aria-label={`Bajar prioridad de ${t}`}
                disabled={i === value.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </button>
            </>
          )}
          <button
            aria-label={`Quitar ${t}`}
            onClick={() => onChange(value.filter((v) => v !== t))}
          >
            ×
          </button>
        </div>
      ))}
      {!value.length && (
        <small>{ranked ? "Sin preferencia" : "Sin exclusiones"}</small>
      )}
    </fieldset>
  );
}
