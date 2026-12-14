import { type Result, compare } from "./engine";
import { type Preferences } from "./model";
let db: IDBDatabase | undefined;
let opening: Promise<IDBDatabase> | undefined;
// One database per tab, so a search in one tab never overwrites another tab's results.
const databaseName = `traza-results-v1-${crypto.randomUUID()}`;
if (typeof window !== "undefined")
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    db?.close();
    db = undefined;
    indexedDB.deleteDatabase(databaseName);
  });
export async function openResults() {
  if (db) return db;
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open(databaseName, 1);
    r.onupgradeneeded = () => {
      const store = r.result.createObjectStore("results", { keyPath: "key" });
      store.createIndex("entry", "entryKey");
      store.createIndex("idle", "idleKey");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    db = await opening;
    return db;
  } finally {
    opening = undefined;
  }
}
function key(r: Result, p: Preferences, scope: string): IDBValidKey[] {
  return [
    scope,
    -r.count,
    -r.teacherScore,
    -r.groupScore,
    r.timePenalty,
    p.compact ? r.idle : 0,
    p.compact ? r.consecutivePenalty : 0,
    p.fewerDays ? r.attendance : 0,
    r.ids.join("\u001f"),
  ];
}
export async function clearResults(scope?: string) {
  const d = await openResults();
  await new Promise<void>((yes, no) => {
    const tx = d.transaction("results", "readwrite");
    if (scope === undefined) tx.objectStore("results").clear();
    else
      tx.objectStore("results").delete(IDBKeyRange.bound([scope], [scope, []]));
    tx.oncomplete = () => yes();
    tx.onerror = () => no(tx.error);
    tx.onabort = () => no(tx.error);
  });
}
export async function putResults(
  rs: Result[],
  p: Preferences,
  scope = "default",
) {
  const d = await openResults();
  await new Promise<void>((yes, no) => {
    const tx = d.transaction("results", "readwrite");
    for (const r of rs)
      tx.objectStore("results").put({
        ...r,
        key: key(r, p, scope),
        entryKey: [
          scope,
          -r.count,
          -r.teacherScore,
          -r.groupScore,
          r.earliest,
          r.ids.join("\u001f"),
        ],
        idleKey: [
          scope,
          -r.count,
          -r.teacherScore,
          -r.groupScore,
          r.idle,
          r.ids.join("\u001f"),
        ],
      });
    tx.oncomplete = () => yes();
    tx.onerror = () => no(tx.error);
    tx.onabort = () => no(tx.error);
  });
}
export async function resultPage(
  offset: number,
  count: number | null,
  query: string,
  names: Map<string, string>,
  sort: "preferences" | "entry" | "idle" = "preferences",
  scope = "default",
) {
  const d = await openResults();
  return new Promise<Result[]>((yes, no) => {
    const rows: Result[] = [];
    const tx = d.transaction("results"),
      range =
        count === null
          ? IDBKeyRange.bound([scope], [scope, []])
          : IDBKeyRange.bound(
              [scope, -count],
              [scope, -count + 1],
              false,
              true,
            ),
      store = tx.objectStore("results"),
      req = (sort === "preferences" ? store : store.index(sort)).openCursor(
        range,
      );
    let skipped = 0;
    req.onerror = () => no(req.error);
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) {
        yes(rows);
        return;
      }
      const r = cur.value as Result;
      if (
        (count === null || r.count === count) &&
        (!query ||
          r.ids.some((id) =>
            (names.get(id) || "")
              .toLocaleLowerCase()
              .includes(query.toLocaleLowerCase()),
          ))
      ) {
        if (skipped++ >= offset) rows.push(r);
      }
      if (rows.length === 20) {
        yes(rows);
        return;
      }
      cur.continue();
    };
  });
}
export { compare };
