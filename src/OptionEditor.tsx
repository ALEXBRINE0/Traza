import { useRef, useState } from "react";
import { expandLaboratories, validate, type Option } from "./model";
import { SessionEditor } from "./SessionEditor";
import { useDialogFocus } from "./useDialogFocus";
import { errorMessage } from "./browser-utils";

const fields = {
  code: "Código asignatura",
  name: "Materia",
  registration: "Codhora",
  group: "Grupo",
  period: "Período (ej. II 2026)",
  campus: "Sede",
  teacher: "Profesor teoría",
  faculty: "Facultad",
  career: "Carrera",
} as const;

export const blankOption = (): Option => ({
  id: crypto.randomUUID(),
  code: "",
  name: "",
  registration: "",
  group: "",
  period: "",
  campus: "",
  faculty: "",
  career: "",
  teacher: "",
  sessions: [],
  sources: [{ document: "Entrada manual", page: 1 }],
  warnings: ["Entrada manual"],
  reviewed: false,
});

// An edited option must be valid on its own and once split into its lab
// variants, because the engine only ever sees the expanded variants.
function parseEditedOption(draft: Option, sessionsJson: string): Option {
  let sessions: Option["sessions"];
  try {
    sessions = JSON.parse(sessionsJson);
  } catch {
    throw Error("Las sesiones no tienen un formato JSON válido.");
  }
  const value = { ...draft, sessions, reviewed: false };
  const errors = validate(value, false);
  if (!errors.length)
    errors.push(...expandLaboratories([value]).flatMap((v) => validate(v)));
  if (errors.length) throw Error(errors.join("; "));
  return value;
}

export function OptionEditor({
  option,
  onSave,
  onCancel,
}: {
  option: Option;
  onSave: (option: Option) => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState(option);
  const [sessionsJson, setSessionsJson] = useState(() =>
    JSON.stringify(option.sessions, null, 2),
  );
  const [error, setError] = useState("");
  useDialogFocus(dialog, onCancel);

  function save() {
    try {
      onSave(parseEditedOption(draft, sessionsJson));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="modal-backdrop">
      <section
        ref={dialog}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="option-editor-title"
      >
        <h2 id="option-editor-title">Corregir opción completa</h2>
        <p>
          Sesiones: day 0–6; start/end en minutos. T=teoría, L=laboratorio. No
          se inventan componentes.
        </p>
        <div className="form-grid">
          {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
            <label key={key}>
              {fields[key]}
              <input
                value={draft[key]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <SessionEditor text={sessionsJson} onChange={setSessionsJson} />
        {!!option.extractionIssues?.length && (
          <label className="check">
            <input
              type="checkbox"
              onChange={(e) => {
                if (e.target.checked)
                  setDraft({
                    ...draft,
                    extractionIssues: [],
                    warnings: [
                      ...draft.warnings,
                      "Celdas sin asociar corregidas manualmente contra la fuente",
                    ],
                  });
              }}
            />
            He corregido todas las celdas sin asociar y completado las sesiones
            contra el PDF.
          </label>
        )}
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
        <div className="toolbar">
          <button className="primary" onClick={save}>
            Guardar corrección
          </button>
          <button onClick={onCancel}>Cancelar</button>
        </div>
      </section>
    </div>
  );
}
