import {
  expandLaboratories,
  type Choice,
  type Option,
  type Preferences,
} from "./model";
import { type Request } from "./engine";
const normalized = (values: string[]) => [
  ...new Set(values.map((v) => v.trim()).filter(Boolean)),
];
export function snapshotRequest(
  options: Option[],
  choices: Choice[],
  preferences: Preferences,
): Request {
  return structuredClone({
    options: expandLaboratories(options),
    choices: choices.map((c) => ({
      ...c,
      teachers: normalized(c.teachers),
      groups: normalized(c.groups),
      excludeTeachers: normalized(c.excludeTeachers),
      excludeGroups: normalized(c.excludeGroups),
    })),
    preferences,
  });
}
