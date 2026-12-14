const process = [
  {
    title: "Trae tus horarios",
    text: "Varios PDFs, una tabla verificable. Cada clase conserva su documento y página.",
  },
  {
    title: "Decide qué quieres cursar",
    text: "Materias indispensables y preferencias flexibles, claramente separadas.",
  },
  {
    title: "Encuentra tu combinación",
    text: "Búsqueda exacta, horarios semanales y códigos para tu matrícula.",
  },
];

export function HomeStep({
  onStart,
  onOpenFavorites,
  hasData,
  onResume,
}: {
  onStart: () => void;
  onOpenFavorites: () => void;
  hasData: boolean;
  onResume: () => void;
}) {
  return (
    <section className="hero">
      <div className="welcome-layout">
        <div className="welcome-main">
          <p className="eyebrow">MENOS VUELTAS. MÁS CLARIDAD.</p>
          <h1>
            Tu horario ideal,
            <br />
            <em>a tu manera.</em>
          </h1>
          <p className="lead">
            Elige tus materias. Encuentra horarios sin superposiciones y llega
            al día de matrícula con un plan y sus alternativas.
          </p>
          <div className="toolbar">
            <button className="primary" onClick={onStart}>
              Empezar con mis PDFs →
            </button>
            {hasData && (
              <button onClick={onResume}>Continuar donde lo dejé</button>
            )}
            <span className="muted">
              Gratis · Sin registro · En tu dispositivo
            </span>
          </div>
        </div>
        <div className="welcome-return">
          <span className="eyebrow">¿YA TIENES UN PLAN?</span>
          <h2>Tu favorito te espera.</h2>
          <p>
            Abre tus horarios guardados. Si un grupo se llenó, encuentra un
            reemplazo conservando las demás materias.
          </p>
          <button onClick={onOpenFavorites}>Abrir mis favoritos →</button>
          <small>No necesitas volver a cargar los PDFs de un favorito.</small>
        </div>
      </div>
      <p className="pdf-origin">
        Descarga tus PDFs en <strong>Horario de grupo</strong> de la{" "}
        <a href="https://matricula.utp.ac.pa/" target="_blank" rel="noreferrer">
          página de matrícula UTP
        </a>
        . Elige un grupo y descárgalo; repite uno a uno con los demás grupos que
        quieras comparar. Luego carga aquí todos esos archivos para agilizar la
        planificación.
      </p>
      <div className="hero-grid">
        {process.map((item, i) => (
          <article key={item.title}>
            <span className="process-number">
              {String(i + 1).padStart(2, "0")}
            </span>
            <b>{item.title}</b>
            <p>{item.text}</p>
          </article>
        ))}
      </div>
      <div className="notice">
        Proyecto independiente. No pertenece al sistema oficial de la UTP, no
        realiza matrículas ni verifica cupos, prerrequisitos o elegibilidad
        académica.
      </div>
    </section>
  );
}
