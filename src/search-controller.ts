import { snapshotRequest } from "./request";
import { type Request, type Result } from "./engine";
import { type Preferences } from "./model";

export type SearchState = {
  status: "idle" | "running" | "complete" | "incomplete";
  id: string | null;
  request: Request | null;
  total: number;
  nodes: number;
  max: number;
  revision: number;
  error: string;
};
type Reply = { type: "batch" | "done"; batch: Result[]; nodes: number };
type Dependencies = {
  worker: () => Worker;
  write: (
    scope: string,
    batch: Result[],
    preferences: Preferences,
  ) => Promise<void>;
  clear: (scope: string) => Promise<void>;
  id?: () => string;
};
type Job = {
  id: string;
  request: Request;
  worker: Worker | null;
  cancelled: boolean;
  write: Promise<void>;
};
const initial = (): SearchState => ({
  status: "idle",
  id: null,
  request: null,
  total: 0,
  nodes: 0,
  max: 0,
  revision: 0,
  error: "",
});

// One owner for snapshots, worker events and pending writes. A retired job can
// finish its own transaction, but can never publish into the current search.
export class SearchController {
  private state: SearchState = initial();
  private job: Job | null = null;
  private listeners = new Set<() => void>();
  private cleanup: Promise<void> = Promise.resolve();
  private cleanupError: unknown = null;
  constructor(private dependencies: Dependencies) {}
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(patch: Partial<SearchState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }
  private terminate(job: Job) {
    if (job.worker) {
      job.worker.onmessage = null;
      job.worker.onerror = null;
      job.worker.terminate();
      job.worker = null;
    }
  }
  invalidate = () => {
    const old = this.job;
    this.job = null;
    if (old) {
      old.cancelled = true;
      this.terminate(old);
      this.cleanup = this.cleanup
        .then(async () => {
          await old.write.catch(() => undefined);
          await this.dependencies.clear(old.id);
        })
        .catch((error) => {
          this.cleanupError = error;
        });
    }
    this.publish({ ...initial(), revision: this.state.revision + 1 });
  };
  settled = async () => {
    await this.cleanup;
  };
  start = async (request: Request) => {
    const snapshot = snapshotRequest(
      request.options,
      request.choices,
      request.preferences,
    );
    this.invalidate();
    const job: Job = {
      id: this.dependencies.id?.() ?? crypto.randomUUID(),
      request: snapshot,
      worker: null,
      cancelled: false,
      write: Promise.resolve(),
    };
    this.job = job;
    this.publish({ status: "running", id: job.id, request: snapshot });
    try {
      await this.cleanup;
      if (this.job !== job) return;
      if (this.cleanupError) throw this.cleanupError;
      const worker = this.dependencies.worker();
      job.worker = worker;
      worker.onmessage = (event) => {
        void this.receive(job, event.data as Reply);
      };
      worker.onerror = (event) => {
        if (this.job !== job || job.cancelled) return;
        this.terminate(job);
        this.publish({
          status: "incomplete",
          error: `La búsqueda se interrumpió: ${event.message}`,
        });
      };
      worker.postMessage({ type: "start", request: snapshot });
    } catch (error) {
      if (this.job !== job) return;
      this.terminate(job);
      this.publish({
        status: "incomplete",
        error: `No se pudo iniciar la búsqueda local: ${String(error)}`,
      });
    }
  };
  private async receive(job: Job, reply: Reply) {
    if (this.job !== job || job.cancelled) return;
    try {
      job.write = this.dependencies.write(
        job.id,
        reply.batch,
        job.request.preferences,
      );
      await job.write;
      if (this.job !== job) return;
      const max = reply.batch.reduce(
        (n, r) => Math.max(n, r.count),
        this.state.max,
      );
      this.publish({
        total: this.state.total + reply.batch.length,
        nodes: reply.nodes,
        max,
        revision: this.state.revision + 1,
        status: job.cancelled
          ? "incomplete"
          : reply.type === "done"
            ? "complete"
            : "running",
      });
      if (reply.type === "done") this.terminate(job);
      else if (!job.cancelled) job.worker?.postMessage({ type: "next" });
    } catch (error) {
      if (this.job !== job) return;
      this.terminate(job);
      this.publish({
        status: "incomplete",
        error: `No se pudo guardar el bloque local: ${String(error)}. La enumeración NO está completa. Libera almacenamiento o busca por subconjuntos.`,
      });
    }
  }
  cancel = () => {
    if (!this.job || this.state.status !== "running") return;
    this.job.cancelled = true;
    this.terminate(this.job);
    this.publish({ status: "incomplete" });
  };
  dispose = () => {
    this.invalidate();
  };
}
