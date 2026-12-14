import { useState } from "react";
import { type Choice } from "../model";
import {
  courseGroups,
  courseTeachers,
  filterCourses,
  type Course,
} from "../courses";
import { PreferencePicker } from "../PreferencePicker";

export function CoursesStep({
  courses,
  choices,
  onToggle,
  onPatch,
  onContinue,
}: {
  courses: Course[];
  choices: Choice[];
  onToggle: (code: string) => void;
  onPatch: (code: string, patch: Partial<Choice>) => void;
  onContinue: () => void;
}) {
  const [query, setQuery] = useState("");
  return (
    <section>
      <p className="eyebrow">PASO 03</p>
      <h1>¿Qué quieres cursar?</h1>
      <p>
        Una asignatura se identifica por su código. Se elegirá como máximo una
        opción completa por código. Los períodos distintos nunca se mezclan.
        Para desplazarte entre sedes, configura un traslado adecuado.
      </p>
      <input
        className="search"
        placeholder="Buscar por nombre o código"
        aria-label="Buscar asignaturas"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {filterCourses(courses, query).map((course) => (
        <CourseCard
          key={course.code}
          course={course}
          choice={choices.find((c) => c.code === course.code)}
          onToggle={() => onToggle(course.code)}
          onPatch={(patch) => onPatch(course.code, patch)}
        />
      ))}
      {!courses.length && (
        <p className="empty">
          Aún no hay asignaturas. Carga y revisa tus documentos primero.
        </p>
      )}
      <div className="next-step">
        <span>
          <b>{choices.length}</b> materias seleccionadas. Las preferencias no
          reducen la cantidad de materias.
        </span>
        <button
          className="primary"
          disabled={!choices.length}
          onClick={onContinue}
        >
          Configurar horario →
        </button>
      </div>
    </section>
  );
}

function CourseCard({
  course,
  choice,
  onToggle,
  onPatch,
}: {
  course: Course;
  choice?: Choice;
  onToggle: () => void;
  onPatch: (patch: Partial<Choice>) => void;
}) {
  const teachers = courseTeachers(course);
  const groups = courseGroups(course);
  return (
    <article className="course">
      <label className="course-title">
        <input type="checkbox" checked={!!choice} onChange={onToggle} />
        <span>
          <b>{course.name}</b>
          <small>
            {course.code} · {course.options.length} opciones ·{" "}
            {course.options.filter((o) => o.reviewed).length} revisadas
          </small>
        </span>
      </label>
      <p className="muted">
        Profesores: {teachers.join(" · ")}
        <br />
        Grupos: {groups.join(" · ")}
      </p>
      {choice && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={choice.required}
              onChange={(e) => onPatch({ required: e.target.checked })}
            />
            Indispensable — nunca omitir
          </label>
          <div className="form-grid">
            <PreferencePicker
              label="Profesores preferidos, en orden"
              available={teachers}
              value={choice.teachers}
              onChange={(v) => onPatch({ teachers: v })}
            />
            <PreferencePicker
              label="Grupos preferidos, en orden"
              available={groups}
              value={choice.groups}
              onChange={(v) => onPatch({ groups: v })}
            />
            <PreferencePicker
              label="Profesores excluidos (obligatorio)"
              available={teachers}
              value={choice.excludeTeachers}
              onChange={(v) => onPatch({ excludeTeachers: v })}
              ranked={false}
            />
            <PreferencePicker
              label="Grupos excluidos (obligatorio)"
              available={groups}
              value={choice.excludeGroups}
              onChange={(v) => onPatch({ excludeGroups: v })}
              ranked={false}
            />
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={choice.hardTeachers}
              onChange={(e) => onPatch({ hardTeachers: e.target.checked })}
            />
            Restricción obligatoria: usar exclusivamente los profesores
            indicados (incluye laboratorio)
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={choice.hardGroups}
              onChange={(e) => onPatch({ hardGroups: e.target.checked })}
            />
            Restricción obligatoria: usar exclusivamente los grupos indicados
          </label>
        </>
      )}
    </article>
  );
}
