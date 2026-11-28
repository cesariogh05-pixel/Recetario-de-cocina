export async function agregarValoraciones(supabase, recetas) {
  if (!recetas?.length) return [];

  const idsRecetas = [
    ...new Set(recetas.map((receta) => receta.id_receta)),
  ];

  const { data, error } = await supabase
    .from("valoraciones_recetas")
    .select("id_receta, promedio, total_valoraciones")
    .in("id_receta", idsRecetas);

  if (error) {
    console.error(
      "Error al obtener valoraciones:",
      error.message
    );

    return recetas.map((receta) => ({
      ...receta,
      promedio: null,
      total_valoraciones: null,
    }));
  }

  const valoraciones = new Map(
    (data || []).map((valoracion) => [
      String(valoracion.id_receta),
      valoracion,
    ])
  );

  return recetas.map((receta) => {
    const valoracion = valoraciones.get(
      String(receta.id_receta)
    );

    return {
      ...receta,
      promedio: Number(valoracion?.promedio ?? 0),
      total_valoraciones: Number(
        valoracion?.total_valoraciones ?? 0
      ),
    };
  });
}