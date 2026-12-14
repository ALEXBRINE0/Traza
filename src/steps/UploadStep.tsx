import { MAX_FILES_PER_UPLOAD } from "../upload";

export function UploadStep({
  busy,
  loadedCount,
  onUpload,
  onContinue,
}: {
  busy: boolean;
  loadedCount: number;
  onUpload: (files: FileList | null) => void;
  onContinue: () => void;
}) {
  return (
    <section>
      <p className="eyebrow">PASO 01</p>
      <h1>Todo empieza con tus PDFs.</h1>
      <p className="lead">
        Carga los PDFs originales con texto seleccionable. Se reconocen los
        horarios descargados del portal de matrícula.
      </p>
      <label className={busy ? "upload is-busy" : "upload"}>
        <span className="upload-icon" aria-hidden="true">
          {busy ? "…" : "↑"}
        </span>
        <b>Seleccionar documentos PDF o JSON</b>
        <span>
          Hasta {MAX_FILES_PER_UPLOAD} archivos a la vez · 30 MB / PDF · 100
          páginas / PDF
        </span>
        <input
          aria-label="Cargar documentos"
          disabled={busy}
          type="file"
          multiple
          accept=".pdf,.json"
          onChange={(e) => {
            onUpload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {busy && <p role="status">Procesando documentos…</p>}
      {loadedCount > 0 && !busy && (
        <div className="next-step">
          <span>
            Ya tienes <b>{loadedCount}</b> opciones cargadas. Puedes añadir más
            documentos o continuar.
          </span>
          <button className="primary" onClick={onContinue}>
            Revisar datos →
          </button>
        </div>
      )}
      <div className="cards">
        <article>
          <h3>Privacidad por diseño</h3>
          <p>
            Los documentos se procesan en memoria. Los resultados se guardan
            temporalmente.
          </p>
        </article>
        <article>
          <h3>Sin asociaciones inventadas</h3>
          <p>
            Las subdivisiones y datos ambiguos se señalan. Ninguna opción entra
            al motor hasta que confirmes su revisión.
          </p>
        </article>
      </div>
    </section>
  );
}
