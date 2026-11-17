import React, { useEffect, useState } from "react";
import {
  days,
  clock,
  sessionLabel,
  expandLaboratories,
  minutes,
  defaults,
  validate,
  deduplicate,
  confirmReviewed,
  importOptions,
  type Option,
  type Choice,
  type Preferences,
} from "./model";

import { conflicts, diagnose, type Request, type Result } from "./engine";
import { clearResults, resultPage } from "./store";
import { Calendar } from "./Calendar";
import { SessionEditor } from "./SessionEditor";
import { TimeInput } from "./TimeInput";
import { PreferencePicker } from "./PreferencePicker";
import { Alternatives } from "./AlternativePanel";
import { MAX_FILES_PER_UPLOAD, prepareUpload } from "./upload";
import { useScheduleSearch } from "./use-schedule-search";
import { FavoritePanel } from "./FavoritePanel";
import { FavoriteSave } from "./FavoriteSave";
import { Manual } from "./UserManual";
import utpLogo from "./assets/utp-logo.png";
import "./style.css";
import "./theme.css";
const steps = [
  "Inicio",
  "Documentos",
  "Revisión",
  "Materias",
  "Preferencias",
  "Combinaciones",
  "Horario",
  "Diagnóstico",
  "Mis favoritos",
];
const list = (s: string) =>
  s
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
function download(name: string, value: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function App({ initialOptions = [] }: { initialOptions?: Option[] }) {
  const [manualReturn, setManualReturn] = useState(0);
  const [step, setStep] = useState(0),
    [options, setOptions] = useState<Option[]>(() =>
      expandLaboratories(initialOptions),
    ),
    [choices, setChoices] = useState<Choice[]>([]),
    [prefs, setPrefs] = useState<Preferences>(defaults),
    [message, setMessage] = useState(""),
    [warnings, setWarnings] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [reviewSearch, setReviewSearch] = useState(""),
    [courseSearch, setCourseSearch] = useState(""),
    [editor, setEditor] = useState<Option | null>(null),
    [sessionText, setSessionText] = useState(""),
    [page, setPage] = useState(0),
    [category, setCategory] = useState<number | null>(null),
    [resultQuery, setResultQuery] = useState(""),
    [sortMode, setSortMode] = useState<"preferences" | "entry" | "idle">(
      "preferences",
    ),
    [results, setResults] = useState<Result[]>([]),
    [active, setActive] = useState<Result | null>(null),
    [copyMsg, setCopyMsg] = useState("");
  const searchState = useScheduleSearch();
  const {
    controller,
    status,
    id: runId,
    request: run,
    total,
    nodes,
    max,
    revision,
  } = searchState;
  const [baseline, setBaseline] = useState<number | null>(null);
  useEffect(() => {
    if (searchState.error) setMessage(searchState.error);
  }, [searchState.error]);
  useEffect(() => {
    if (!editor) return;
    const modal = document.querySelector<HTMLElement>('[role="dialog"]');
    const before = document.activeElement as HTMLElement | null;
    modal?.querySelector<HTMLInputElement>("input")?.focus();
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setEditor(null);
        return;
      }
      if (e.key !== "Tab" || !modal) return;
      const fields = Array.from(
        modal.querySelectorAll<HTMLElement>(
          "button,input,select,textarea,summary",
        ),
      ).filter(
        (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0,
      );
      const first = fields[0],
        last = fields[fields.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", keys);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keys);
      document.body.style.overflow = old;
      before?.focus();
    };
  }, [editor?.id]);
  useEffect(() => {
    let live = true;
    if (!run || !runId) return;
    const names = new Map(
      run.options.map((o) => [
        o.id,
        `${o.name} ${o.code} ${o.group} ${o.teacher} ${o.sessions.map((s) => s.teacher).join(" ")} ${o.registration}`,
      ]),
    );
    resultPage(page * 20, category, resultQuery, names, sortMode, runId)
      .then((r) => {
        if (live) setResults(r);
      })
      .catch((e) => {
        if (live) setMessage(String(e));
      });
    return () => {
      live = false;
    };
  }, [run, runId, page, category, resultQuery, revision, sortMode]);
  function invalidate() {
    controller.invalidate();
    setResults([]);
    setActive(null);
    setPage(0);
    setCategory(null);
    setResultQuery("");
    setCopyMsg("");
  }
  function updateOptions(os: Option[]) {
    invalidate();
    setOptions(expandLaboratories(os));
  }
  async function upload(files: FileList | null) {
    if (!files) return;
    let batch: File[];
    try {
      batch = prepareUpload(files);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
      return;
    }
    invalidate();
    setBusy(true);
    let next = [...options];
    const ws: string[] = [];
    try {
      for (const [index, f] of batch.entries()) {
        const progress = (detail: string) =>
          setMessage(`Archivo ${index + 1}/${batch.length} · ${detail}`);
        progress(f.name);
        try {
          if (f.name.toLowerCase().endsWith(".json")) {
            if (f.size > 10 * 1024 * 1024) throw Error("JSON supera 10 MB");
            next.push(...importOptions(JSON.parse(await f.text())));
          } else if (f.name.toLowerCase().endsWith(".pdf")) {
            const { readPdf } = await import("./pdf");
            const r = await readPdf(f, progress);
            next.push(...r.options);
            ws.push(...r.warnings);
          } else throw Error("Elige archivos PDF o JSON");
        } catch (e) {
          ws.push(`${f.name}: ${String(e)}`);
        }
      }
      updateOptions(next);
      setWarnings(ws);
      setMessage(
        `${deduplicate(next).length} opciones cargadas. Revisa los datos antes de utilizarlos.`,
      );
      setStep(2);
    } finally {
      setBusy(false);
    }
  }
  function edit(o: Option) {
    setEditor(o);
    setSessionText(JSON.stringify(o.sessions, null, 2));
  }
  function saveEditor() {
    if (!editor) return;
    try {
      const value = {
        ...editor,
        sessions: JSON.parse(sessionText),
        reviewed: false,
      };
      const e = validate(value, false);
      if (!e.length)
        e.push(...expandLaboratories([value]).flatMap((o) => validate(o)));
      if (e.length) throw Error(e.join("; "));
      updateOptions(options.map((o) => (o.id === editor.id ? value : o)));
      setEditor(null);
      setMessage(
        "Datos corregidos. Confirma la opción después de contrastarla con el documento.",
      );
    } catch (e) {
      setMessage(String(e));
    }
  }
  function toggle(code: string) {
    invalidate();
    setChoices((cs) =>
      cs.some((c) => c.code === code)
        ? cs.filter((c) => c.code !== code)
        : [
            ...cs,
            {
              code,
              required: false,
              teachers: [],
              groups: [],
              excludeTeachers: [],
              excludeGroups: [],
              hardTeachers: false,
              hardGroups: false,
            },
          ],
    );
  }
  function patchChoice(code: string, patch: Partial<Choice>) {
    invalidate();
    setChoices((cs) =>
      cs.map((c) => (c.code === code ? { ...c, ...patch } : c)),
    );
  }
  function patchPrefs(patch: Partial<Preferences>) {
    invalidate();
    setPrefs((p) => ({ ...p, ...patch }));
  }
  async function start() {
    if (!choices.length) {
      setMessage("Selecciona al menos una asignatura.");
      setStep(3);
      return;
    }
    if (
      prefs.entry !== null &&
      prefs.exit !== null &&
      prefs.entry > prefs.exit
    ) {
      setMessage("La entrada debe ser anterior a la salida.");
      setStep(4);
      return;
    }
    setMessage("");
    setResults([]);
    setActive(null);
    setPage(0);
    setCategory(null);
    setResultQuery("");
    setCopyMsg("");
    setStep(5);
    try {
      await controller.start({ options, choices, preferences: prefs });
    } catch (error) {
      setMessage(String(error));
    }
  }
  function goStep(next: number) {
    if (next === 5 && !run) {
      void start();
      return;
    }
    setStep(next);
  }
  function stop() {
    controller.cancel();
  }
  const selectedOptions =
    active && run
      ? active.ids
          .map((id) => run.options.find((o) => o.id === id)!)
          .filter(Boolean)
      : [];
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      setCopyMsg("Copiado");
    } catch {
      setCopyMsg(
        "El navegador no permitió copiar; selecciona el código manualmente.",
      );
    }
  }
  const courses = [
    ...new Set([...options.map((o) => o.code), ...choices.map((c) => c.code)]),
  ]
    .map((code) => ({
      code,
      name:
        options.find((o) => o.code === code)?.name ||
        `${code} — sin opciones disponibles`,
      os: options.filter((o) => o.code === code),
    }))
    .filter((c) =>
      `${c.code} ${c.name}`
        .toLowerCase()
        .includes((step === 2 ? reviewSearch : courseSearch).toLowerCase()),
    );
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setStep(0);
          }}
        >
          <img
            className="utp-logo"
            src={utpLogo}
            alt="Logo de la Universidad Tecnológica de Panamá"
          />
          <span className="brand-name">
            traza<small>PLANIFICADOR DE MATRÍCULA</small>
          </span>
        </a>
        <div className="header-meta">
          <span className="independent-label">
            Proyecto independiente · No es el sistema oficial UTP
          </span>
          <button className="header-favorites" onClick={() => setStep(8)}>
            Mis favoritos
          </button>
        </div>
      </header>
      <div className="shell">
        <aside aria-label="Pasos">
          <p className="eyebrow">TU ESPACIO DE MATRÍCULA</p>
          <label className="mobile-step">
            ¿Qué quieres hacer?
            <select
              value={step}
              onChange={(e) => goStep(Number(e.target.value))}
            >
              {steps.map((label, i) => (
                <option key={label} value={i}>
                  {i + 1}. {label}
                </option>
              ))}
            </select>
          </label>
          <nav>
            {steps.map((s, i) => (
              <button
                key={s}
                aria-current={step === i ? "step" : undefined}
                disabled={busy}
                className={step === i ? "nav-active" : ""}
                onClick={() => goStep(i)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s}
              </button>
            ))}
          </nav>
        </aside>
        <main id="contenido" tabIndex={-1}>
          <div className="topline">
            <span>
              {step === 0
                ? "BIENVENIDO A TU PRÓXIMO SEMESTRE"
                : step === 9
                  ? "MANUAL DE USUARIO"
                  : steps[step].toUpperCase()}
            </span>
            <span>
              {options.filter((o) => o.reviewed).length} opciones revisadas
            </span>
          </div>
          {message && (
            <div className="notice" role="status">
              {message}
              <button
                className="dismiss"
                aria-label="Cerrar mensaje"
                onClick={() => setMessage("")}
              >
                ×
              </button>
            </div>
          )}
          {step > 0 && step < 6 && (
            <div className="step-context">
              <div>
                <b>{step} de 5</b>
                <span>
                  {
                    [
                      "",
                      "Carga tus PDFs",
                      "Comprueba los datos",
                      "Elige tus materias",
                      "Define tus preferencias",
                      "Explora tus opciones",
                    ][step]
                  }
                </span>
              </div>
              <progress
                max={5}
                value={step}
                aria-label="Paso de planificación"
              />
            </div>
          )}
          {step === 0 && (
            <section className="hero">
              <div className="welcome-layout">
                <div className="welcome-main">
                  <p className="eyebrow">MENOS VUELTAS. MÁS CLARIDAD.</p>
                  <h1>
                    Tu horario ideal,
                    <br />
                    <em>a tu manera.</em>
                  </h1>
                  <p className="lead">
                    Elige tus materias. Encuentra horarios sin superposiciones y
                    llega al día de matrícula con un plan y sus alternativas.
                  </p>
                  <div className="toolbar">
                    <button className="primary" onClick={() => setStep(1)}>
                      Empezar con mis PDFs →
                    </button>
                    <span className="muted">
                      Gratis · Sin registro · En tu dispositivo
                    </span>
                  </div>
                </div>
                <div className="welcome-return">
                  <span className="eyebrow">¿YA TIENES UN PLAN?</span>
                  <h2>Tu favorito te espera.</h2>
                  <p>
                    Abre tus horarios guardados. Si un grupo se llenó, encuentra
                    un reemplazo conservando las demás materias.
                  </p>
                  <button onClick={() => setStep(8)}>
                    Abrir mis favoritos →
                  </button>
                  <small>
                    No necesitas volver a cargar los PDFs de un favorito.
                  </small>
                </div>
              </div>
              <p className="pdf-origin">
                Descarga tus PDFs en <strong>Horario de grupo</strong> de la{" "}
                <a
                  href="https://matricula.utp.ac.pa/"
                  target="_blank"
                  rel="noreferrer"
                >
                  página de matrícula UTP
                </a>
                . Elige un grupo y descárgalo; repite uno a uno con los demás
                grupos que quieras comparar. Luego carga aquí todos esos
                archivos para agilizar la planificación.
              </p>
              <div className="hero-grid">
                <article>
                  <span className="process-number">01</span>
                  <b>Trae tus horarios</b>
                  <p>
                    Varios PDFs, una tabla verificable. Cada clase conserva su
                    documento y página.
                  </p>
                </article>
                <article>
                  <span className="process-number">02</span>
                  <b>Decide qué quieres cursar</b>
                  <p>
                    Materias indispensables y preferencias flexibles, claramente
                    separadas.
                  </p>
                </article>
                <article>
                  <span className="process-number">03</span>
                  <b>Encuentra tu combinación</b>
                  <p>
                    Búsqueda exacta, horarios semanales y códigos para tu
                    matrícula.
                  </p>
                </article>
              </div>
              <div className="notice">
                Proyecto independiente. No pertenece al sistema oficial de la
                UTP, no realiza matrículas ni verifica cupos, prerrequisitos o
                elegibilidad académica.
              </div>
            </section>
          )}
          {step === 1 && (
            <section>
              <p className="eyebrow">PASO 01</p>
              <h1>Todo empieza con tus PDFs.</h1>
              <p className="lead">
                Carga los PDFs originales con texto seleccionable. Se reconocen
                los horarios descargados del portal de matrícula.
              </p>
              <label className="upload">
                <span className="upload-icon">↑</span>
                <b>Seleccionar documentos PDF o JSON</b>
                <span>
                  Hasta {MAX_FILES_PER_UPLOAD} archivos a la vez · 30 MB / PDF ·
                  100 páginas / PDF
                </span>
                <input
                  aria-label="Cargar documentos"
                  disabled={busy}
                  type="file"
                  multiple
                  accept=".pdf,.json"
                  onChange={(e) => {
                    void upload(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {busy && <p role="status">Procesando documentos…</p>}
              <div className="cards">
                <article>
                  <h3>Privacidad por diseño</h3>
                  <p>
                    Los documentos se procesan en memoria. Los resultados se
                    guardan temporalmente.
                  </p>
                </article>
                <article>
                  <h3>Sin asociaciones inventadas</h3>
                  <p>
                    Las subdivisiones y datos ambiguos se señalan. Ninguna
                    opción entra al motor hasta que confirmes su revisión.
                  </p>
                </article>
              </div>
            </section>
          )}
          {step === 2 && (
            <section>
              <p className="eyebrow">PASO 02 · CONTROL DE CALIDAD</p>
              <h1>Revisa antes de combinar.</h1>
              <p>
                Contrasta cada opción con el PDF. Las horas incompletas o
                superpuestas impiden confirmarla. Los laboratorios A/B/C se
                ofrecen como alternativas completas; el motor explora cada uno
                conservando la teoría y los componentes comunes. La confirmación
                en lote solo incluye opciones completas de la vista actual.
              </p>
              {warnings.map((w, i) => (
                <p className="warning" key={i}>
                  {w}
                </p>
              ))}
              <div className="toolbar">
                <input
                  placeholder="Buscar materia o código"
                  aria-label="Buscar materia"
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                />
                <button
                  disabled={
                    !courses.some((c) =>
                      c.os.some((o) => !o.reviewed && !validate(o).length),
                    )
                  }
                  onClick={() =>
                    updateOptions(
                      confirmReviewed(
                        options,
                        new Set(courses.flatMap((c) => c.os.map((o) => o.id))),
                      ),
                    )
                  }
                >
                  Confirmar revisión de opciones completas visibles
                </button>
                <button
                  onClick={() =>
                    edit({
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
                    })
                  }
                >
                  + Opción manual
                </button>
                <button
                  disabled={!options.length}
                  onClick={() =>
                    download(
                      "opciones-revisables.json",
                      JSON.stringify(options, null, 2),
                    )
                  }
                >
                  Exportar datos
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Estado / origen",
                        "Materia / código",
                        "Codhora / grupo",
                        "Profesores / sesiones / laboratorios",
                        "Acciones",
                      ].map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {courses
                      .flatMap((c) => c.os)
                      .map((o) => (
                        <tr key={o.id}>
                          <td>
                            <span className={o.reviewed ? "tag good" : "tag"}>
                              {o.reviewed ? "Revisada" : "Por revisar"}
                            </span>
                            <small>
                              {o.sources
                                .map((s) => `${s.document} · p. ${s.page}`)
                                .join("; ")}
                            </small>
                            <small>
                              {o.period} · {o.campus}
                            </small>
                          </td>
                          <td>
                            <b>{o.name}</b>
                            <small>{o.code}</small>
                          </td>
                          <td>
                            <b>{o.registration}</b>
                            <small>{o.group}</small>
                            {o.labVariant && (
                              <span className="tag good">
                                Laboratorio {o.labVariant}
                              </span>
                            )}
                          </td>
                          <td>
                            {o.sessions.map((s, i) => (
                              <small key={i}>
                                {days[s.day]} {clock(s.start)}–{clock(s.end)} ·{" "}
                                {sessionLabel(s.kind)} ·{" "}
                                {s.teacher || "Profesor pendiente"} · Aula{" "}
                                {s.room || "pendiente"}
                              </small>
                            ))}
                            {!!validate(o).length && (
                              <p className="warning">
                                {validate(o).join("; ")}
                              </p>
                            )}
                            <details>
                              <summary>
                                Advertencias ({o.warnings.length})
                              </summary>
                              {o.warnings.map((w, i) => (
                                <p key={i}>{w}</p>
                              ))}
                            </details>
                          </td>
                          <td>
                            <button onClick={() => edit(o)}>Corregir</button>
                            <button
                              onClick={() =>
                                edit({
                                  ...o,
                                  id: crypto.randomUUID(),
                                  reviewed: false,
                                })
                              }
                            >
                              Crear alternativa corregida
                            </button>
                            <label className="check">
                              <input
                                type="checkbox"
                                checked={o.reviewed}
                                disabled={!!validate(o).length}
                                onChange={(e) =>
                                  updateOptions(
                                    options.map((a) =>
                                      a.id === o.id
                                        ? { ...a, reviewed: e.target.checked }
                                        : a,
                                    ),
                                  )
                                }
                              />
                              Confirmo revisión
                            </label>
                            <button
                              onClick={() =>
                                updateOptions(
                                  options.filter((a) => a.id !== o.id),
                                )
                              }
                            >
                              Eliminar opción
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {!options.length && (
                <p className="empty">
                  Todavía no hay datos. Carga un PDF o añade una opción manual.
                </p>
              )}
              <button className="primary" onClick={() => setStep(3)}>
                Elegir materias →
              </button>
            </section>
          )}
          {step === 3 && (
            <section>
              <p className="eyebrow">PASO 03</p>
              <h1>¿Qué quieres cursar?</h1>
              <p>
                Una asignatura se identifica por su código. Se elegirá como
                máximo una opción completa por código. Los períodos distintos
                nunca se mezclan. Para desplazarte entre sedes, configura un
                traslado adecuado.
              </p>
              <input
                className="search"
                placeholder="Buscar por nombre o código"
                aria-label="Buscar asignaturas"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
              />
              {courses.map((c) => {
                const chosen = choices.find((a) => a.code === c.code);
                const teachers = [
                  ...new Set(
                    c.os
                      .flatMap((o) => [
                        o.teacher,
                        ...o.sessions.map((s) => s.teacher),
                      ])
                      .filter(Boolean),
                  ),
                ];
                return (
                  <article className="course" key={c.code}>
                    <label className="course-title">
                      <input
                        type="checkbox"
                        checked={!!chosen}
                        onChange={() => toggle(c.code)}
                      />
                      <span>
                        <b>{c.name}</b>
                        <small>
                          {c.code} · {c.os.length} opciones ·{" "}
                          {c.os.filter((o) => o.reviewed).length} revisadas
                        </small>
                      </span>
                    </label>
                    <p className="muted">
                      Profesores: {teachers.join(" · ")}
                      <br />
                      Grupos:{" "}
                      {[...new Set(c.os.map((o) => o.group))].join(" · ")}
                    </p>
                    {chosen && (
                      <>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={chosen.required}
                            onChange={(e) =>
                              patchChoice(c.code, {
                                required: e.target.checked,
                              })
                            }
                          />
                          Indispensable — nunca omitir
                        </label>
                        <div className="form-grid">
                          <PreferencePicker
                            label="Profesores preferidos, en orden"
                            available={teachers}
                            value={chosen.teachers}
                            onChange={(v) =>
                              patchChoice(c.code, { teachers: v })
                            }
                          />
                          <PreferencePicker
                            label="Grupos preferidos, en orden"
                            available={[...new Set(c.os.map((o) => o.group))]}
                            value={chosen.groups}
                            onChange={(v) => patchChoice(c.code, { groups: v })}
                          />
                          <PreferencePicker
                            label="Profesores excluidos (obligatorio)"
                            available={teachers}
                            value={chosen.excludeTeachers}
                            onChange={(v) =>
                              patchChoice(c.code, { excludeTeachers: v })
                            }
                            ranked={false}
                          />
                          <PreferencePicker
                            label="Grupos excluidos (obligatorio)"
                            available={[...new Set(c.os.map((o) => o.group))]}
                            value={chosen.excludeGroups}
                            onChange={(v) =>
                              patchChoice(c.code, { excludeGroups: v })
                            }
                            ranked={false}
                          />
                        </div>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={chosen.hardTeachers}
                            onChange={(e) =>
                              patchChoice(c.code, {
                                hardTeachers: e.target.checked,
                              })
                            }
                          />
                          Restricción obligatoria: usar exclusivamente los
                          profesores indicados (incluye laboratorio)
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={chosen.hardGroups}
                            onChange={(e) =>
                              patchChoice(c.code, {
                                hardGroups: e.target.checked,
                              })
                            }
                          />
                          Restricción obligatoria: usar exclusivamente los
                          grupos indicados
                        </label>
                      </>
                    )}
                  </article>
                );
              })}
              <p>
                {choices.length} materias seleccionadas. Las preferencias no
                reducen la cantidad de materias.
              </p>
              <button
                className="primary"
                onClick={() => {
                  setChoices((cs) =>
                    cs.map((c) => ({
                      ...c,
                      teachers: list(c.teachers.join(";")),
                      groups: list(c.groups.join(";")),
                      excludeTeachers: list(c.excludeTeachers.join(";")),
                      excludeGroups: list(c.excludeGroups.join(";")),
                    })),
                  );
                  setStep(4);
                }}
              >
                Configurar horario →
              </button>
            </section>
          )}
          {step === 4 && (
            <section>
              <p className="eyebrow">PASO 04</p>
              <h1>Un horario a tu ritmo.</h1>
              <p>
                Por defecto son preferencias de ordenamiento. Solo las casillas
                explícitas las convierten en restricciones obligatorias. Puedes
                borrar una hora para dejarla sin preferencia; un límite
                obligatorio solo aplica a las horas indicadas.
              </p>
              <div className="form-grid">
                <label>
                  Entrada preferida
                  <TimeInput
                    aria-label="Entrada preferida"
                    value={prefs.entry}
                    onValue={(value) => patchPrefs({ entry: value })}
                  />
                  <small>
                    {prefs.entry === null
                      ? "Sin preferencia"
                      : clock(prefs.entry)}
                  </small>
                </label>
                <label>
                  Salida preferida
                  <TimeInput
                    aria-label="Salida preferida"
                    value={prefs.exit}
                    onValue={(value) => patchPrefs({ exit: value })}
                  />
                  <small>
                    {prefs.exit === null
                      ? "Sin preferencia"
                      : clock(prefs.exit)}
                  </small>
                </label>
                <label>
                  Jornada preferida
                  <select
                    value={prefs.shift}
                    onChange={(e) =>
                      patchPrefs({
                        shift: e.target.value as Preferences["shift"],
                      })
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
                    max="180"
                    value={prefs.transfer}
                    onChange={(e) =>
                      patchPrefs({
                        transfer: Math.min(
                          180,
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
                  onChange={(e) => patchPrefs({ hardTime: e.target.checked })}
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
                      onChange={() =>
                        patchPrefs({
                          freeDays: prefs.freeDays.includes(i)
                            ? prefs.freeDays.filter((d) => d !== i)
                            : [...prefs.freeDays, i],
                        })
                      }
                    />
                    {d}
                  </label>
                ))}
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={prefs.hardDays}
                  onChange={(e) => patchPrefs({ hardDays: e.target.checked })}
                />
                Días libres como restricción obligatoria
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={prefs.compact}
                  onChange={(e) => patchPrefs({ compact: e.target.checked })}
                />
                Minimizar horas muertas; desempatar favoreciendo intervalos
                cercanos a 5 minutos
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={prefs.fewerDays}
                  onChange={(e) => patchPrefs({ fewerDays: e.target.checked })}
                />
                Preferir menos días de asistencia
              </label>
              <div className="notice">
                No se añade margen por defecto. 10:00 AM–12:00 PM puede seguir a
                8:00 AM–10:00 AM. Un traslado mayor que cero sí excluye parejas
                con menos tiempo entre clases.
              </div>
              <button
                className="primary"
                disabled={!choices.length || status === "running"}
                onClick={() => void start()}
              >
                Generar combinaciones reales →
              </button>
              <button onClick={() => patchPrefs(structuredClone(defaults))}>
                Restablecer preferencias horarias
              </button>
            </section>
          )}
          {step === 5 && (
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
                    {max}/{run?.choices.length || choices.length}
                  </b>
                  <span>
                    {status === "complete"
                      ? "máximo verificado"
                      : "mejor encontrado hasta ahora"}
                  </span>
                </article>
                <article>
                  <b>
                    {status === "running"
                      ? "En proceso"
                      : status === "complete"
                        ? "Completada"
                        : status === "incomplete"
                          ? "Incompleta"
                          : "Sin búsqueda"}
                  </b>
                  <span>{nodes.toLocaleString()} nodos explorados</span>
                </article>
              </div>
              <p aria-live="polite">
                {status === "running"
                  ? "Explorando. Aún no se conocen todas las soluciones; el orden de la lista puede cambiar."
                  : status === "complete"
                    ? "Búsqueda exhaustiva completada: todas las combinaciones no vacías del conjunto revisado y permitido están disponibles."
                    : status === "incomplete"
                      ? "Búsqueda interrumpida. Los resultados guardados son válidos, pero no representan todas las combinaciones."
                      : "Selecciona materias y genera una búsqueda."}
              </p>
              {status === "running" && (
                <button onClick={stop}>Cancelar búsqueda</button>
              )}
              <div className="toolbar">
                <select
                  aria-label="Cantidad de materias"
                  value={category ?? ""}
                  onChange={(e) => {
                    setCategory(
                      e.target.value === "" ? null : Number(e.target.value),
                    );
                    setPage(0);
                  }}
                >
                  <option value="">Todas las combinaciones</option>
                  {Array.from({ length: run?.choices.length || 0 }, (_, i) => {
                    const n = (run?.choices.length || 0) - i;
                    return (
                      <option value={n} key={n}>
                        {i === 0
                          ? "Todas las materias"
                          : i === 1
                            ? "Una materia menos"
                            : i === 2
                              ? "Dos materias menos"
                              : `${i} materias menos`}{" "}
                        ({n})
                      </option>
                    );
                  })}
                </select>
                <select
                  aria-label="Ordenar combinaciones"
                  value={sortMode}
                  onChange={(e) => {
                    setSortMode(e.target.value as typeof sortMode);
                    setPage(0);
                  }}
                >
                  <option value="preferences">Preferencias configuradas</option>
                  <option value="entry">Entrada más temprana</option>
                  <option value="idle">Menos horas muertas</option>
                </select>
                <input
                  aria-label="Buscar resultados"
                  placeholder="Buscar materia, profesor, grupo o código"
                  value={resultQuery}
                  onChange={(e) => {
                    setResultQuery(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <p className="muted">
                Siempre primero: más materias → prioridad de profesores →
                grupos. Orden secundario predeterminado: horario → horas muertas
                → días (según preferencias).
              </p>
              {results.map((r, i) => (
                <article className="result" key={r.ids.join()}>
                  <div>
                    <span className="eyebrow">OPCIÓN {page * 20 + i + 1}</span>
                    <h3>
                      {r.count} de {run?.choices.length} materias{" "}
                      <span className="tag good">
                        Cero conflictos verificados
                      </span>
                    </h3>
                    <p>
                      {clock(r.earliest)}–{clock(r.latest)} · {r.attendance}{" "}
                      días · {7 - r.attendance} días libres · {r.idle} min
                      libres
                    </p>
                    <p>
                      {r.ids
                        .map(
                          (id) => run?.options.find((o) => o.id === id)?.name,
                        )
                        .join(" · ")}
                    </p>
                    <small>
                      {r.ids
                        .map((id) => {
                          const o = run?.options.find((o) => o.id === id);
                          return o
                            ? `${o.code} · ${o.group}${o.labVariant ? ` · Lab. ${o.labVariant}` : ""} · Codhora ${o.registration}`
                            : "";
                        })
                        .join(" / ")}
                      <br />
                      Profesores preferidos incluidos: {r.preferredCount} ·
                      Puntuación de prioridad: {r.teacherScore} · Indispensables
                      cumplidas
                    </small>
                  </div>
                  <button
                    onClick={() => {
                      setActive(r);
                      setStep(6);
                    }}
                  >
                    Ver horario →
                  </button>
                </article>
              ))}
              {!results.length && (
                <p className="empty">
                  No hay combinaciones en esta vista.
                  {status === "complete" &&
                    " Consulta el diagnóstico para revisar las restricciones."}
                </p>
              )}
              <div className="toolbar">
                <button disabled={!page} onClick={() => setPage((p) => p - 1)}>
                  ← Anterior
                </button>
                <span>Página {page + 1} · bloques de 20</span>
                <button
                  disabled={results.length < 20}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente →
                </button>
                <button onClick={() => setStep(7)}>
                  ¿Por qué no puedo matricular estas materias?
                </button>
              </div>
            </section>
          )}
          {step === 6 && (
            <section>
              <button className="back-link" onClick={() => goStep(5)}>
                ← Volver a combinaciones
              </button>
              <p className="eyebrow">PASO 06</p>
              <h1>Este puede ser tu horario.</h1>
              {active && run ? (
                <>
                  <p>
                    {active.count}/{run.choices.length} materias ·
                    Indispensables cumplidas · Cero superposiciones verificadas
                  </p>
                  <FavoriteSave
                    key={active.ids.join()}
                    options={selectedOptions}
                    request={run}
                    onOpen={() => setStep(8)}
                  />
                  <Calendar options={selectedOptions} />
                  <h2>Códigos para matricular</h2>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Materia</th>
                          <th>C. Asig.</th>
                          <th>Grupo</th>
                          <th>Profesor / componentes</th>
                          <th>Codhora</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOptions.map((o) => (
                          <tr key={o.id}>
                            <td>{o.name}</td>
                            <td>{o.code}</td>
                            <td>
                              {o.group}
                              {o.labVariant && (
                                <small>Laboratorio {o.labVariant}</small>
                              )}
                            </td>
                            <td>
                              {[
                                ...new Set(
                                  o.sessions.map(
                                    (s) =>
                                      `${sessionLabel(s.kind)}: ${s.teacher || "s/d"}`,
                                  ),
                                ),
                              ].join("; ")}
                            </td>
                            <td>
                              <b>{o.registration}</b>{" "}
                              <button onClick={() => void copy(o.registration)}>
                                Copiar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="toolbar">
                    <button
                      onClick={() =>
                        void copy(
                          selectedOptions.map((o) => o.registration).join("\n"),
                        )
                      }
                    >
                      Copiar todos los códigos
                    </button>
                    <button
                      onClick={() =>
                        download(
                          "resumen-matricula.txt",
                          selectedOptions
                            .map(
                              (o) =>
                                `${o.name} (${o.code}) · Grupo ${o.group} · Codhora ${o.registration}\n${o.sessions.map((s) => `${days[s.day]} ${clock(s.start)}–${clock(s.end)} ${sessionLabel(s.kind)} ${s.teacher} ${s.room}`).join("\n")}`,
                            )
                            .join("\n\n"),
                          "text/plain",
                        )
                      }
                    >
                      Descargar resumen
                    </button>
                    <button onClick={() => window.print()}>
                      Imprimir horario
                    </button>
                  </div>
                  <p role="status">{copyMsg}</p>
                  <p className="warning">
                    Verifica códigos, cupos y requisitos en el sistema oficial.
                    Esta herramienta no realiza la matrícula.
                  </p>
                </>
              ) : (
                <p className="empty">
                  Selecciona una combinación del explorador.
                </p>
              )}
            </section>
          )}
          {step === 8 && <FavoritePanel />}
          {step === 7 && (
            <section>
              <p className="eyebrow">PASO 07 · EVIDENCIA, NO SUPOSICIONES</p>
              <h1>¿Por qué no puedo matricular estas materias?</h1>
              {run ? (
                <>
                  <div className="notice">
                    {status === "complete"
                      ? `Máximo comprobado: ${max} de ${run.choices.length} materias bajo las restricciones actuales. ${total === 0 ? "No hay una combinación no vacía que cumpla todas las condiciones, incluidas las indispensables." : ""}`
                      : "La búsqueda no está completa. No se puede demostrar todavía el máximo ni la imposibilidad global."}
                  </div>
                  {diagnose(run).map((m, i) => (
                    <p className="warning" key={i}>
                      {m}
                    </p>
                  ))}
                  <p>
                    Una pareja conflictiva de grupos no demuestra que dos
                    asignaturas sean imposibles usando todas sus alternativas.
                    La imposibilidad global solo se concluye cuando termina la
                    búsqueda.
                  </p>
                  <Alternatives
                    key={JSON.stringify(run)}
                    request={run}
                    maximum={max}
                    complete={status === "complete"}
                  />
                  <h2>Revisar parejas concretas</h2>
                  <ConflictInspector request={run} />
                  <h2>Probar un cambio autorizado</h2>
                  <p>
                    Para verificar una alternativa, conserva el máximo actual y
                    cambia únicamente la restricción que quieras relajar en
                    Materias o Preferencias. Genera otra búsqueda completa. No
                    se relaja ninguna condición automáticamente.
                  </p>
                  <button
                    disabled={status !== "complete"}
                    onClick={() => {
                      setBaseline(max);
                      setStep(3);
                    }}
                  >
                    Conservar máximo y revisar restricciones
                  </button>
                  {baseline !== null && status === "complete" && (
                    <p className="notice">
                      Comparación de búsquedas completas: máximo anterior{" "}
                      {baseline}; máximo actual {max}. Abre una combinación
                      actual para comprobar sus grupos, profesores y sesiones.
                      Esta comparación no prueba que el cambio sea mínimo.
                    </p>
                  )}
                  <p>
                    Las opciones de las combinaciones de máxima cantidad en el
                    explorador son alternativas verificadas bajo las condiciones
                    de esta búsqueda.
                  </p>
                </>
              ) : (
                <p className="empty">
                  Ejecuta una búsqueda con tus datos revisados para obtener un
                  diagnóstico.
                </p>
              )}
            </section>
          )}
          {step === 9 && <Manual onBack={() => setStep(manualReturn)} />}
          <footer>
            Herramienta independiente, sin afiliación oficial con la UTP.
            <button
              disabled={busy || step === 9}
              onClick={() => {
                setManualReturn(step);
                setStep(9);
              }}
            >
              Leer manual
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                invalidate();
                await controller.settled();
                await clearResults();
                setOptions([]);
                setChoices([]);
                setWarnings([]);
                setBaseline(null);
                setMessage("Datos y resultados locales eliminados.");
              }}
            >
              Borrar sesión (conserva favoritos)
            </button>
          </footer>
        </main>
      </div>
      {editor && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Corregir opción"
          >
            <h2>Corregir opción completa</h2>
            <p>
              Sesiones: day 0–6; start/end en minutos. T=teoría, L=laboratorio.
              No se inventan componentes.
            </p>
            <div className="form-grid">
              {(
                [
                  "code",
                  "name",
                  "registration",
                  "group",
                  "period",
                  "campus",
                  "teacher",
                  "faculty",
                  "career",
                ] as const
              ).map((k) => (
                <label key={k}>
                  {
                    {
                      code: "Código asignatura",
                      name: "Materia",
                      registration: "Codhora",
                      group: "Grupo",
                      period: "Período (ej. II 2026)",
                      campus: "Sede",
                      teacher: "Profesor teoría",
                      faculty: "Facultad",
                      career: "Carrera",
                    }[k]
                  }
                  <input
                    value={editor[k]}
                    onChange={(e) =>
                      setEditor({ ...editor, [k]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <SessionEditor text={sessionText} onChange={setSessionText} />
            {!!editor.extractionIssues?.length && (
              <label className="check">
                <input
                  type="checkbox"
                  onChange={(e) => {
                    if (e.target.checked)
                      setEditor({
                        ...editor,
                        extractionIssues: [],
                        warnings: [
                          ...editor.warnings,
                          "Celdas sin asociar corregidas manualmente contra la fuente",
                        ],
                      });
                  }}
                />
                He corregido todas las celdas sin asociar y completado las
                sesiones contra el PDF.
              </label>
            )}
            <p role="alert">{message}</p>
            <div className="toolbar">
              <button
                className="primary"
                onClick={() => {
                  if (!options.some((o) => o.id === editor.id)) {
                    try {
                      const o = {
                        ...editor,
                        sessions: JSON.parse(sessionText),
                      };
                      const es = validate(o, false);
                      if (!es.length)
                        es.push(
                          ...expandLaboratories([o]).flatMap((v) =>
                            validate(v),
                          ),
                        );
                      if (es.length) throw Error(es.join("; "));
                      updateOptions([...options, o]);
                      setEditor(null);
                    } catch (e) {
                      setMessage(String(e));
                    }
                  } else saveEditor();
                }}
              >
                Guardar corrección
              </button>
              <button onClick={() => setEditor(null)}>Cancelar</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
function ConflictInspector({ request: r }: { request: Request }) {
  const [a, setA] = useState(""),
    [b, setB] = useState("");
  const os = r.options.filter((o) => r.choices.some((c) => c.code === o.code));
  const x = os.find((o) => o.id === a),
    y = os.find((o) => o.id === b);
  const pairs = x && y ? conflicts(x, y, r.preferences.transfer) : [];
  return (
    <>
      <div className="form-grid">
        {[a, b].map((v, i) => (
          <label key={i}>
            Opción {i + 1}
            <select
              value={v}
              onChange={(e) => (i === 0 ? setA : setB)(e.target.value)}
            >
              <option value="">Seleccionar</option>
              {os.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {o.group} · {o.registration} · {o.teacher}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {x && y && (
        <>
          {x.code === y.code && (
            <p>Son alternativas de la misma asignatura: solo se elige una.</p>
          )}
          {x.period !== y.period && (
            <p className="warning">Períodos incompatibles.</p>
          )}
          {pairs.map((p, i) => (
            <p key={i} className="warning">
              {days[p.a.day]}: {x.name} ({x.group}) {clock(p.a.start)}–
              {clock(p.a.end)} {p.a.kind} y {y.name} ({y.group}){" "}
              {clock(p.b.start)}–{clock(p.b.end)} {p.b.kind}:{" "}
              {p.a.start < p.b.end && p.b.start < p.a.end
                ? "superposición temporal"
                : "traslado insuficiente"}
              .
            </p>
          ))}
          {!pairs.length && (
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
