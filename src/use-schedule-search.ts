import { useEffect, useState, useSyncExternalStore } from "react";
import { SearchController } from "./search-controller";
import { clearResults, putResults } from "./store";
export function useScheduleSearch() {
  const [controller] = useState(
    () =>
      new SearchController({
        worker: () =>
          new Worker(new URL("./search.worker.ts", import.meta.url), {
            type: "module",
          }),
        write: (id, batch, prefs) => putResults(batch, prefs, id),
        clear: (id) => clearResults(id),
      }),
  );
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
  );
  useEffect(() => () => controller.dispose(), [controller]);
  return { controller, ...state };
}
