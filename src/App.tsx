import { useEffect, useState } from "react";
import {
  expandLaboratories,
  defaults,
  deduplicate,
  importOptions,
  type Option,
  type Choice,
  type Preferences,
} from "./model";
import { type Result } from "./engine";
import { clearResults, resultPage } from "./store";
import { prepareUpload } from "./upload";
import { useScheduleSearch } from "./use-schedule-search";
import { FavoritePanel } from "./FavoritePanel";
import { Manual } from "./UserManual";
import { OptionEditor } from "./OptionEditor";
import { errorMessage } from "./browser-utils";
import { groupCourses, newChoice } from "./courses";
import {
  Step,
  stepLabels,
  flowSteps,
  flowHints,
  navGroups,
  isFlowStep,
} from "./navigation";
import { HomeStep } from "./steps/HomeStep";
import { UploadStep } from "./steps/UploadStep";
import { ReviewStep } from "./steps/ReviewStep";
import { CoursesStep } from "./steps/CoursesStep";
import { PreferencesStep } from "./steps/PreferencesStep";
import { ResultsStep, PAGE_SIZE, type SortMode } from "./steps/ResultsStep";
import { ScheduleStep } from "./steps/ScheduleStep";
import { DiagnosisStep } from "./steps/DiagnosisStep";
import utpLogo from "./assets/utp-logo.png";
import "./styles.css";

const MAX_JSON_BYTES = 10 * 1024 * 1024;

export function App({ initialOptions = [] }: { initialOptions?: Option[] }) {
  const [step, setStep] = useState<Step>(Step.Home);
  const [manualReturn, setManualReturn] = useState<Step>(Step.Home);
  const [options, setOptions] = useState<Option[]>(() =>
    expandLaboratories(initialOptions),
  );
  const [choices, setChoices] = useState<Choice[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(defaults);
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Option | null>(null);
  const [page, setPage] = useState(0);
  const [category, setCategory] = useState<number | null>(null);
  const [resultQuery, setResultQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("preferences");
  const [results, setResults] = useState<Result[]>([]);
  const [active, setActive] = useState<Result | null>(null);
  const [baseline, setBaseline] = useState<number | null>(null);

  const search = useScheduleSearch();
  const {
    controller,
    status,
    id: runId,
    request: run,
    total,
    nodes,
    max,
    revision,
  } = search;

  useEffect(() => {
    if (search.error) setMessage(search.error);
  }, [search.error]);

  // Results live in IndexedDB; only the visible page is loaded into memory.
  useEffect(() => {
    if (!run || !runId) return;
    let live = true;
    const searchText = new Map(
      run.options.map((o) => [
        o.id,
        `${o.name} ${o.code} ${o.group} ${o.teacher} ${o.sessions.map((s) => s.teacher).join(" ")} ${o.registration}`,
      ]),
    );
    resultPage(
      page * PAGE_SIZE,
      category,
      resultQuery,
      searchText,
      sortMode,
      runId,
    )
      .then((rows) => live && setResults(rows))
      .catch((e) => live && setMessage(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [run, runId, page, category, resultQuery, revision, sortMode]);

  function resetResultView() {
    setResults([]);
    setActive(null);
    setPage(0);
    setCategory(null);
    setResultQuery("");
  }

  // Any change to data, courses or preferences makes previous results stale.
  function invalidate() {
    controller.invalidate();
    resetResultView();
  }

  function updateOptions(next: Option[]) {
    invalidate();
    setOptions(expandLaboratories(next));
  }

  async function upload(files: FileList | null) {
    if (!files) return;
    let batch: File[];
    try {
      batch = prepareUpload(files);
    } catch (error) {
      setMessage(errorMessage(error));
      return;
    }
    invalidate();
    setBusy(true);
    const next = [...options];
    const fileWarnings: string[] = [];
    try {
      for (const [index, file] of batch.entries()) {
        const progress = (detail: string) =>
          setMessage(`Archivo ${index + 1}/${batch.length} · ${detail}`);
        progress(file.name);
        const name = file.name.toLowerCase();
        try {
          if (name.endsWith(".json")) {
            if (file.size > MAX_JSON_BYTES) throw Error("JSON supera 10 MB");
            next.push(...importOptions(JSON.parse(await file.text())));
          } else if (name.endsWith(".pdf")) {
            const { readPdf } = await import("./pdf");
            const read = await readPdf(file, progress);
            next.push(...read.options);
            fileWarnings.push(...read.warnings);
          } else throw Error("Elige archivos PDF o JSON");
        } catch (e) {
          fileWarnings.push(`${file.name}: ${errorMessage(e)}`);
        }
      }
      updateOptions(next);
      setWarnings(fileWarnings);
      setMessage(
        `${deduplicate(next).length} opciones cargadas. Revisa los datos antes de utilizarlos.`,
      );
      setStep(Step.Review);
    } finally {
      setBusy(false);
    }
  }

  function saveEdited(edited: Option) {
    const exists = options.some((o) => o.id === edited.id);
    updateOptions(
      exists
        ? options.map((o) => (o.id === edited.id ? edited : o))
        : [...options, edited],
    );
    setEditing(null);
    setMessage(
      "Datos corregidos. Confirma la opción después de contrastarla con el documento.",
    );
  }

  function toggleCourse(code: string) {
    invalidate();
    setChoices((cs) =>
      cs.some((c) => c.code === code)
        ? cs.filter((c) => c.code !== code)
        : [...cs, newChoice(code)],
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

  async function startSearch() {
    if (!choices.length) {
      setMessage("Selecciona al menos una asignatura.");
      setStep(Step.Courses);
      return;
    }
    if (
      prefs.entry !== null &&
      prefs.exit !== null &&
      prefs.entry > prefs.exit
    ) {
      setMessage("La entrada debe ser anterior a la salida.");
      setStep(Step.Preferences);
      return;
    }
    setMessage("");
    resetResultView();
    setStep(Step.Results);
    try {
      await controller.start({ options, choices, preferences: prefs });
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  // Opening Combinaciones without a current search starts one with current data.
  function goStep(next: Step) {
    if (next === Step.Results && !run) {
      void startSearch();
      return;
    }
    setStep(next);
  }

  async function clearSession() {
    if (
      !window.confirm(
        "¿Borrar documentos, materias y resultados de esta planificación? Tus favoritos se conservan.",
      )
    )
      return;
    invalidate();
    await controller.settled();
    await clearResults();
    setOptions([]);
    setChoices([]);
    setWarnings([]);
    setBaseline(null);
    setStep(Step.Home);
    setMessage("Datos y resultados locales eliminados.");
  }

  const courses = groupCourses(options, choices);
  const reviewedCount = options.filter((o) => o.reviewed).length;
  const optionById = new Map(run?.options.map((o) => [o.id, o]));
  const activeOptions =
    active?.ids
      .map((id) => optionById.get(id))
      .filter((o): o is Option => !!o) ?? [];

  const stepDone: Partial<Record<Step, boolean>> = {
    [Step.Upload]: options.length > 0,
    [Step.Review]: reviewedCount > 0,
    [Step.Courses]: choices.length > 0,
    [Step.Preferences]: !!run,
    [Step.Results]: status === "complete",
  };
  const flowIndex = (flowSteps as readonly Step[]).indexOf(step) + 1;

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
            setStep(Step.Home);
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
          <button
            className="header-favorites"
            onClick={() => setStep(Step.Favorites)}
          >
            Mis favoritos
          </button>
        </div>
      </header>
      <div className="shell">
        <aside aria-label="Pasos">
          <label className="mobile-step">
            ¿Qué quieres hacer?
            <select
              value={step === Step.Manual ? manualReturn : step}
              disabled={busy}
              onChange={(e) => goStep(Number(e.target.value) as Step)}
            >
              {navGroups.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.steps.map((s) => (
                    <option key={s} value={s}>
                      {stepLabels[s]}
                      {stepDone[s] ? " ✓" : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={Step.Favorites}>
                {stepLabels[Step.Favorites]}
              </option>
            </select>
          </label>
          <nav>
            {navGroups.map((group) => (
              <div className="nav-group" key={group.title}>
                <p className="nav-group-title">{group.title}</p>
                {group.steps.map((s) => (
                  <NavButton
                    key={s}
                    step={s}
                    current={step}
                    done={!!stepDone[s]}
                    disabled={busy}
                    onSelect={goStep}
                  />
                ))}
              </div>
            ))}
            <NavButton
              step={Step.Favorites}
              current={step}
              done={false}
              disabled={busy}
              onSelect={goStep}
              className="nav-favorites"
            />
          </nav>
        </aside>
        <main id="contenido" tabIndex={-1}>
          <div className="topline">
            <span>
              {step === Step.Home
                ? "BIENVENIDO A TU PRÓXIMO SEMESTRE"
                : stepLabels[step].toUpperCase()}
            </span>
            <span>{reviewedCount} opciones revisadas</span>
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
          {isFlowStep(step) && (
            <div className="step-context">
              <div>
                <b>
                  {flowIndex} de {flowSteps.length}
                </b>
                <span>{flowHints[step]}</span>
              </div>
              <progress
                max={flowSteps.length}
                value={flowIndex}
                aria-label="Paso de planificación"
              />
            </div>
          )}
          {step === Step.Home && (
            <HomeStep
              onStart={() => setStep(Step.Upload)}
              onOpenFavorites={() => setStep(Step.Favorites)}
              hasData={options.length > 0}
              onResume={() =>
                setStep(choices.length ? Step.Courses : Step.Review)
              }
            />
          )}
          {step === Step.Upload && (
            <UploadStep
              busy={busy}
              loadedCount={options.length}
              onUpload={(files) => void upload(files)}
              onContinue={() => setStep(Step.Review)}
            />
          )}
          {step === Step.Review && (
            <ReviewStep
              options={options}
              courses={courses}
              warnings={warnings}
              onChange={updateOptions}
              onEdit={setEditing}
              onUpload={() => setStep(Step.Upload)}
              onContinue={() => setStep(Step.Courses)}
            />
          )}
          {step === Step.Courses && (
            <CoursesStep
              courses={courses}
              choices={choices}
              onToggle={toggleCourse}
              onPatch={patchChoice}
              onContinue={() => setStep(Step.Preferences)}
            />
          )}
          {step === Step.Preferences && (
            <PreferencesStep
              prefs={prefs}
              canGenerate={choices.length > 0 && status !== "running"}
              onPatch={patchPrefs}
              onGenerate={() => void startSearch()}
            />
          )}
          {step === Step.Results && (
            <ResultsStep
              run={run}
              status={status}
              total={total}
              max={max}
              nodes={nodes}
              selectedCount={choices.length}
              results={results}
              page={page}
              category={category}
              query={resultQuery}
              sortMode={sortMode}
              onCancel={() => controller.cancel()}
              onPage={setPage}
              onCategory={(value) => {
                setCategory(value);
                setPage(0);
              }}
              onQuery={(value) => {
                setResultQuery(value);
                setPage(0);
              }}
              onSort={(mode) => {
                setSortMode(mode);
                setPage(0);
              }}
              onOpen={(result) => {
                setActive(result);
                setStep(Step.Schedule);
              }}
              onDiagnose={() => setStep(Step.Diagnosis)}
            />
          )}
          {step === Step.Schedule && (
            <ScheduleStep
              active={active}
              run={run}
              options={activeOptions}
              onBack={() => goStep(Step.Results)}
              onOpenFavorites={() => setStep(Step.Favorites)}
            />
          )}
          {step === Step.Diagnosis && (
            <DiagnosisStep
              run={run}
              complete={status === "complete"}
              total={total}
              max={max}
              baseline={baseline}
              onReviseConstraints={(value) => {
                setBaseline(value);
                setStep(Step.Courses);
              }}
              onChooseCourses={() => setStep(Step.Courses)}
            />
          )}
          {step === Step.Favorites && <FavoritePanel />}
          {step === Step.Manual && (
            <Manual onBack={() => setStep(manualReturn)} />
          )}
          <footer>
            Herramienta independiente, sin afiliación oficial con la UTP.
            <button
              disabled={busy || step === Step.Manual}
              onClick={() => {
                setManualReturn(step);
                setStep(Step.Manual);
              }}
            >
              Leer manual
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() => void clearSession()}
            >
              Borrar sesión (conserva favoritos)
            </button>
          </footer>
        </main>
      </div>
      {editing && (
        <OptionEditor
          key={editing.id}
          option={editing}
          onSave={saveEdited}
          onCancel={() => setEditing(null)}
        />
      )}
    </>
  );
}

function NavButton({
  step,
  current,
  done,
  disabled,
  onSelect,
  className,
}: {
  step: Step;
  current: Step;
  done: boolean;
  disabled: boolean;
  onSelect: (step: Step) => void;
  className?: string;
}) {
  const isCurrent = step === current;
  const flowIndex = (flowSteps as readonly Step[]).indexOf(step);
  const marker = done ? "✓" : flowIndex >= 0 ? String(flowIndex + 1) : "•";
  return (
    <button
      aria-current={isCurrent ? "step" : undefined}
      aria-label={done ? `${stepLabels[step]} (completado)` : undefined}
      disabled={disabled}
      className={[className, isCurrent && "nav-active", done && "nav-done"]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onSelect(step)}
    >
      <span aria-hidden="true">{marker}</span>
      {stepLabels[step]}
    </button>
  );
}
