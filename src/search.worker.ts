import { enumerate, type Request } from "./engine";
let iterator: ReturnType<typeof enumerate> | undefined,
  batch: unknown[] = [],
  nodes = 0;
self.onmessage = (e: MessageEvent<{ type: string; request: Request }>) => {
  if (e.data.type === "start") {
    iterator = enumerate(e.data.request);
    nodes = 0;
    batch = [];
  }
  if (e.data.type === "start" || e.data.type === "next") pump();
};
function pump() {
  if (!iterator) return;
  const start = performance.now();
  while (performance.now() - start < 35) {
    const n = iterator.next();
    if (n.done) {
      self.postMessage({ type: "done", batch, nodes });
      iterator = undefined;
      return;
    }
    if (n.value) batch.push(n.value);
    else nodes++;
    if (batch.length >= 200) {
      self.postMessage({ type: "batch", batch, nodes });
      batch = [];
      return;
    }
  }
  self.postMessage({ type: "batch", batch, nodes });
  batch = [];
}
