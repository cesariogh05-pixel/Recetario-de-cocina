// =========================
// VALORACIÓN DE LA RECETA
// =========================

export default function ValoracionReceta({
  promedio,
  totalValoraciones,
}) {
  // Si todavía no se recuperaron las valoraciones
  if (promedio == null || totalValoraciones == null) {
    return null;
  }

  const total = Number(totalValoraciones);
  const calificacion = Number(promedio);

  const tieneValoraciones = total > 0;

  return (
    <div
      className="ml-auto flex shrink-0 items-center gap-1.5"
      aria-label={
        tieneValoraciones
          ? `${calificacion.toFixed(1)} de 5 estrellas. ${total} valoraciones.`
          : "Sin valoraciones"
      }
    >
      {/* ESTRELLA */}

      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill={tieneValoraciones ? "#C99243" : "none"}
        stroke="#C99243"
        strokeWidth="1.5"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1Z" />
      </svg>

      {/* PROMEDIO Y TOTAL DE VALORACIONES */}

      {tieneValoraciones ? (
        <>
          <span className="text-xs font-bold text-[#603B2A]">
            {calificacion.toFixed(1)}
          </span>

          <span className="text-xs text-[#927054]">
            ({total})
          </span>
        </>
      ) : (
        <span className="text-xs text-[#927054]">
          Sin valoraciones
        </span>
      )}
    </div>
  );
}