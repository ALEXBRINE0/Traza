import { type Choice, type Option } from "./model";

export type Course = { code: string; name: string; options: Option[] };

// Includes chosen codes whose options were later removed, so the student can
// still see and unselect them.
export function groupCourses(options: Option[], choices: Choice[]): Course[] {
  const codes = new Set([
    ...options.map((o) => o.code),
    ...choices.map((c) => c.code),
  ]);
  return [...codes].map((code) => {
    const courseOptions = options.filter((o) => o.code === code);
    return {
      code,
      name: courseOptions[0]?.name || `${code} — sin opciones disponibles`,
      options: courseOptions,
    };
  });
}

export function filterCourses(courses: Course[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return courses;
  return courses.filter((c) =>
    `${c.code} ${c.name}`.toLowerCase().includes(needle),
  );
}

export const courseTeachers = (course: Course) => [
  ...new Set(
    course.options
      .flatMap((o) => [o.teacher, ...o.sessions.map((s) => s.teacher)])
      .filter(Boolean),
  ),
];

export const courseGroups = (course: Course) => [
  ...new Set(course.options.map((o) => o.group)),
];

export const newChoice = (code: string): Choice => ({
  code,
  required: false,
  teachers: [],
  groups: [],
  excludeTeachers: [],
  excludeGroups: [],
  hardTeachers: false,
  hardGroups: false,
});
