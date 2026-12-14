// Values are persisted in the mobile <select> and compared numerically, so keep
// them stable. Steps 1–5 form the guided flow; the rest are destinations.
export const Step = {
  Home: 0,
  Upload: 1,
  Review: 2,
  Courses: 3,
  Preferences: 4,
  Results: 5,
  Schedule: 6,
  Diagnosis: 7,
  Favorites: 8,
  Manual: 9,
} as const;
export type Step = (typeof Step)[keyof typeof Step];

export const stepLabels: Record<Step, string> = {
  [Step.Home]: "Inicio",
  [Step.Upload]: "Documentos",
  [Step.Review]: "Revisión",
  [Step.Courses]: "Materias",
  [Step.Preferences]: "Preferencias",
  [Step.Results]: "Combinaciones",
  [Step.Schedule]: "Horario",
  [Step.Diagnosis]: "Diagnóstico",
  [Step.Favorites]: "Mis favoritos",
  [Step.Manual]: "Manual de usuario",
};

export const flowSteps = [
  Step.Upload,
  Step.Review,
  Step.Courses,
  Step.Preferences,
  Step.Results,
] as const;

export const flowHints: Partial<Record<Step, string>> = {
  [Step.Upload]: "Carga tus PDFs",
  [Step.Review]: "Comprueba los datos",
  [Step.Courses]: "Elige tus materias",
  [Step.Preferences]: "Define tus preferencias",
  [Step.Results]: "Explora tus opciones",
};

export const navGroups: { title: string; steps: Step[] }[] = [
  { title: "Empieza aquí", steps: [Step.Home] },
  { title: "Planifica en 5 pasos", steps: [...flowSteps] },
  { title: "Tu resultado", steps: [Step.Schedule, Step.Diagnosis] },
];

export const isFlowStep = (step: Step) =>
  (flowSteps as readonly Step[]).includes(step);
