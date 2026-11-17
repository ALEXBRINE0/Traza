import { useState } from "react";
import { type Option, days, clock, sessionLabel } from "./model";
export function Calendar({ options }: { options: Option[] }) {
  const [detail, setDetail] = useState("");
  const sessions = options.flatMap((o, i) =>
    o.sessions.map((s) => ({ o, s, color: i % 7 })),
  );
  const start =
      Math.floor(Math.min(...sessions.map((x) => x.s.start)) / 60) * 60,
    end = Math.ceil(Math.max(...sessions.map((x) => x.s.end)) / 60) * 60;
  return (
    <>
      <p>
        Selecciona una clase para ver sus detalles. En móvil, desplaza el
        calendario horizontalmente.
      </p>
      <div className="calendar-scroll">
        <div className="calendar" style={{ height: (end - start) * 1.1 + 48 }}>
          <div className="hours">
            {Array.from({ length: (end - start) / 60 + 1 }, (_, i) => (
              <span key={i} style={{ top: i * 66 + 42 }}>
                {clock(start + i * 60)}
              </span>
            ))}
          </div>
          {days.map((day, d) => (
            <div className="day" key={day}>
              <strong>{day}</strong>
              <div className="day-grid" style={{ height: (end - start) * 1.1 }}>
                {sessions
                  .filter((x) => x.s.day === d)
                  .map(({ o, s, color }, i) => (
                    <button
                      key={i}
                      className={`class-block color-${color}`}
                      style={{
                        top: (s.start - start) * 1.1,
                        height: (s.end - s.start) * 1.1,
                      }}
                      onClick={() =>
                        setDetail(
                          `${o.name} · ${sessionLabel(s.kind)} · ${day} ${clock(s.start)}–${clock(s.end)} · ${s.teacher || "Profesor no indicado"} · Grupo ${o.group} · Aula ${s.room || "no indicada"} · Codhora ${o.registration}`,
                        )
                      }
                      title={`${o.name} ${clock(s.start)}–${clock(s.end)}`}
                    >
                      <b>{o.name}</b>
                      <span>
                        {clock(s.start)}–{clock(s.end)} · {sessionLabel(s.kind)}
                      </span>
                      <span>{s.teacher}</span>
                      <span>
                        {o.group} · {s.room || "Aula s/d"} · {o.registration}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      {detail && (
        <p role="status" className="notice">
          {detail}
        </p>
      )}
    </>
  );
}
