import { type Request, conflicts } from "./engine";
import { type Option, type Choice, validate, signature } from "./model";
import { snapshotRequest } from "./request";
export type Favorite = {
  version: 1;
  id: string;
  name: string;
  savedAt: string;
  selected: Option[];
  request: Request;
  unavailable: string[];
};
export const registrationKey = (o: Option) =>
  JSON.stringify([o.period, o.code, o.registration]);
export function makeFavorite(
  name: string,
  selected: Option[],
  request: Request,
): Favorite {
  if (
    !selected.length ||
    selected.some((o) => o.reviewed !== true || validate(o).length) ||
    new Set(selected.map((o) => o.code)).size !== selected.length ||
    selected.some((o, i) =>
      selected
        .slice(i + 1)
        .some(
          (b) =>
            b.period !== o.period ||
            conflicts(o, b, request.preferences.transfer).length,
        ),
    )
  )
    throw Error(
      "El favorito necesita un horario completo, revisado y sin conflictos.",
    );
  return {
    version: 1,
    id: crypto.randomUUID(),
    name: name.trim().slice(0, 120) || "Mi plan de matrícula",
    savedAt: new Date().toISOString(),
    selected: structuredClone(selected),
    request: snapshotRequest(
      request.options.filter((o) => o.reviewed && !validate(o).length),
      request.choices,
      request.preferences,
    ),
    unavailable: [],
  };
}
export function replacementRequest(
  f: Favorite,
  affected: string[],
  targets: string[],
): Request {
  const changed = new Set(affected),
    wanted = new Set(targets),
    fixed = f.selected.filter((o) => !changed.has(o.code));
  if (
    !changed.size ||
    affected.some((code) => !f.selected.some((o) => o.code === code))
  )
    throw Error("Marca al menos una materia para reemplazar.");
  if ([...wanted].some((code) => fixed.some((o) => o.code === code)))
    throw Error("Una materia fija no puede elegirse dos veces.");
  if (
    !wanted.size ||
    [...wanted].some((code) => !f.request.options.some((o) => o.code === code))
  )
    throw Error("Selecciona materias de la oferta guardada.");
  const unavailable = new Set(f.unavailable);
  for (const o of f.selected.filter((o) => changed.has(o.code)))
    unavailable.add(registrationKey(o));
  const choices: Choice[] = [...fixed.map((o) => o.code), ...wanted].map(
    (code) => ({
      ...(f.request.choices.find((c) => c.code === code) ?? {
        code,
        teachers: [],
        groups: [],
        excludeTeachers: [],
        excludeGroups: [],
        hardTeachers: false,
        hardGroups: false,
      }),
      required: true,
    }),
  );
  return snapshotRequest(
    [
      ...fixed,
      ...f.request.options.filter(
        (o) =>
          wanted.has(o.code) &&
          !unavailable.has(registrationKey(o)) &&
          o.period === f.selected[0].period,
      ),
    ],
    choices,
    f.request.preferences,
  );
}
export function changedCodes(before: Option[], after: Option[]) {
  return after.filter(
    (o) => !before.some((b) => signature(b) === signature(o)),
  );
}
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("traza-favorites-v1", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("favorites", { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function readFavorites(): Promise<Favorite[]> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction("favorites", "readonly"),
        r = t.objectStore("favorites").getAll();
      t.oncomplete = () =>
        resolve(
          r.result.sort((a: Favorite, b: Favorite) =>
            b.savedAt.localeCompare(a.savedAt),
          ),
        );
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}
export async function writeFavorite(f: Favorite) {
  if (new TextEncoder().encode(JSON.stringify(f)).byteLength > 10 * 1024 * 1024)
    throw Error("El favorito supera 10 MB. Reduce la oferta cargada.");
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction("favorites", "readwrite");
      t.objectStore("favorites").put(f);
      t.oncomplete = () => resolve();
      t.onabort = () => reject(t.error ?? Error("No se pudo guardar"));
    });
  } finally {
    db.close();
  }
}
export async function removeFavorite(id: string) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction("favorites", "readwrite");
      t.objectStore("favorites").delete(id);
      t.oncomplete = () => resolve();
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

// Backups are untrusted inputs. Validate the complete persisted boundary before use.
export function restoreFavorite(raw: unknown): Favorite {
  const f = raw as Favorite;
  try {
    if (
      !f ||
      f.version !== 1 ||
      typeof f.name !== "string" ||
      !Array.isArray(f.selected) ||
      !Array.isArray(f.unavailable) ||
      f.unavailable.some((v) => typeof v !== "string" || v.length > 2000) ||
      !f.request ||
      !Array.isArray(f.request.options) ||
      f.request.options.length > 10000 ||
      !Array.isArray(f.request.choices)
    )
      throw Error();
    const p = f.request.preferences;
    if (
      !p ||
      ![p.entry, p.exit].every(
        (v) => v === null || (Number.isInteger(v) && v! >= 0 && v! <= 1440),
      ) ||
      !Number.isInteger(p.transfer) ||
      p.transfer < 0 ||
      p.transfer > 180 ||
      ![p.hardTime, p.hardDays, p.compact, p.fewerDays].every(
        (v) => typeof v === "boolean",
      ) ||
      !Array.isArray(p.freeDays) ||
      p.freeDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6) ||
      !["any", "morning", "afternoon", "evening"].includes(p.shift)
    )
      throw Error();
    if (
      f.request.choices.some(
        (c) =>
          !c ||
          typeof c.code !== "string" ||
          ![c.required, c.hardTeachers, c.hardGroups].every(
            (v) => typeof v === "boolean",
          ) ||
          ![c.teachers, c.groups, c.excludeTeachers, c.excludeGroups].every(
            (a) =>
              Array.isArray(a) &&
              a.every((v) => typeof v === "string" && v.length <= 500),
          ),
      )
    )
      throw Error();
    if (
      f.request.options.some(
        (o) =>
          !o ||
          typeof o.id !== "string" ||
          o.reviewed !== true ||
          validate(o).length,
      ) ||
      f.selected.some(
        (o) =>
          !o || !f.request.options.some((c) => signature(c) === signature(o)),
      )
    )
      throw Error();
    const result = makeFavorite(f.name, f.selected, f.request);
    result.unavailable = [...new Set(f.unavailable)];
    return result;
  } catch {
    throw Error(
      "Respaldo incompatible o inválido. No se ha importado ningún dato.",
    );
  }
}
