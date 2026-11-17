import {
  scenarios,
  analyzeScenario,
  type Relaxation,
  type Scenario,
} from "./alternatives";
import { type Request } from "./engine";
let queue: Scenario[] = [],
  index = 0,
  iterator: ReturnType<typeof analyzeScenario> | undefined;
self.onmessage = (
  e: MessageEvent<{ request: Request; allowed: Relaxation }>,
) => {
  queue = scenarios(e.data.request, e.data.allowed);
  index = 0;
  iterator = undefined;
  pump();
};
function pump() {
  const start = performance.now();
  while (index < queue.length && performance.now() - start < 35) {
    if (!iterator) iterator = analyzeScenario(queue[index]);
    const n = iterator.next();
    if (n.done) {
      self.postMessage({
        type: "scenario",
        scenario: queue[index],
        ...n.value,
        index: index + 1,
        total: queue.length,
      });
      iterator = undefined;
      index++;
    }
  }
  if (index === queue.length) {
    self.postMessage({ type: "done", total: queue.length });
    return;
  }
  setTimeout(pump, 0);
}
