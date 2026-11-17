import { useEffect, useRef } from "react";
import readme from "../README.md?raw";
import { manualBlocks } from "./manual-content";
const blocks = manualBlocks(readme);
export function Manual({ onBack }: { onBack: () => void }) {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    root.current?.scrollIntoView({ block: "start" });
    title.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section ref={root} className="user-manual">
      <button className="back-link" onClick={onBack}>
        ← Volver a la página anterior
      </button>
      <p className="eyebrow">GUÍA DE USO · README</p>
      {blocks.map((b, i) =>
        b.type === "heading" ? (
          i === 0 ? (
            <h1 ref={title} tabIndex={-1} key={i}>
              {b.text}
            </h1>
          ) : (
            <h2 key={i}>{b.text}</h2>
          )
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </section>
  );
}
