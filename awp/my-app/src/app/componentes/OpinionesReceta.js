"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { createClient } from "../base/supabase";

const LIMITE = 10;

// ==========================================
// ICONOS
// ==========================================

function Icono({ tipo, size = 16 }) {
  const rutas = {
    editar: (
      <>
        <path d="m16 3 5 5" />
        <path d="M4 20l4-1 12-12-4-4L4 15z" />
      </>
    ),
    eliminar: (
      <>
        <path d="M3 6h18M8 6V3h8v3" />
        <path d="m5 6 1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),
    responder: (
      <>
        <path d="m9 10-5 5 5 5" />
        <path d="M4 15h11a5 5 0 0 0 5-5V4" />
      </>
    ),
    respuestaPadre: (
      <>
        <path d="M5 4v9a4 4 0 0 0 4 4h11" />
        <path d="m15 12 5 5-5 5" />
      </>
    ),
    abajo: <path d="m6 9 6 6 6-6" />,
    arriba: <path d="m6 15 6-6 6 6" />,
    cerrar: <path d="m6 6 12 12M18 6 6 18" />,
    comentario: (
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z" />
    ),
    fijado: (
      <>
        <path d="m16 3 5 5-4 2-3 5-5-5 5-3z" />
        <path d="m11 13-7 7" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {rutas[tipo]}
    </svg>
  );
}

// ==========================================
// ESTRELLAS
// ==========================================

function Estrella({ activa, size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={activa ? "#C99243" : "none"}
      stroke="#C99243"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1Z" />
    </svg>
  );
}

function Estrellas({ valor, size = 20 }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${valor} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((numero) => (
        <Estrella
          key={numero}
          activa={numero <= Math.round(valor)}
          size={size}
        />
      ))}
    </div>
  );
}

// ==========================================
// AVATAR
// ==========================================

function AvatarUsuario({ perfil, pequeno = false }) {
  const [imagenError, setImagenError] = useState(false);

  useEffect(() => {
    setImagenError(false);
  }, [perfil?.foto]);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DFCDB5] bg-[#EADBC5] ${
        pequeno
          ? "h-9 w-9"
          : "h-12 w-12 md:h-14 md:w-14"
      }`}
    >
      {perfil?.foto && !imagenError ? (
        <img
          src={perfil.foto}
          alt=""
          loading="lazy"
          onError={() => setImagenError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="titulo font-bold text-[#805039]">
          {(perfil?.nombre || "U")
            .charAt(0)
            .toUpperCase()}
        </span>
      )}
    </div>
  );
}

// ==========================================
// FECHAS
// ==========================================

function mostrarFecha(fecha) {
  if (!fecha) return "";

  return new Date(fecha).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function FechaPublicacion({ registro }) {
  return (
    <span className="text-xs text-[#927054]">
      {mostrarFecha(registro.fecha_creacion)}

      {registro.fecha_edicion && (
        <span
          className="ml-2 italic"
          title={`Editado el ${mostrarFecha(
            registro.fecha_edicion
          )}`}
        >
          · Editado
        </span>
      )}
    </span>
  );
}

// ==========================================
// BOTONES DE ACCIÓN
// ==========================================

function BotonAccion({
  tipo,
  children,
  onClick,
  disabled,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-1.5 text-xs font-medium hover:underline disabled:opacity-50 ${
        tipo === "eliminar"
          ? "text-[#B05745]"
          : "text-[#805039]"
      }`}
    >
      <Icono tipo={tipo} size={15} />
      {children}
    </button>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function OpinionesReceta({
  idReceta,
  onValoracionChange,
}) {
  const [supabase] = useState(() => createClient());

  const [usuario, setUsuario] = useState(null);
  const [authLista, setAuthLista] = useState(false);

  const [opiniones, setOpiniones] = useState([]);
  const [miOpinion, setMiOpinion] = useState(null);

  const [cantidades, setCantidades] = useState([
    0, 0, 0, 0, 0,
  ]);

  const [totalComentarios, setTotalComentarios] =
    useState(0);

  const [pagina, setPagina] = useState(0);
  const [hayMas, setHayMas] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);

  const [calificacion, setCalificacion] = useState(0);
  const [estrellaHover, setEstrellaHover] = useState(0);
  const [comentario, setComentario] = useState("");
  const [editando, setEditando] = useState(false);

  const [respuestas, setRespuestas] = useState({});
  const [expandidas, setExpandidas] = useState({});

  const [conteosRespuestas, setConteosRespuestas] =
    useState({});

  const [cargandoRespuestas, setCargandoRespuestas] =
    useState({});

  const [respondiendo, setRespondiendo] =
    useState(null);

  const [textoRespuesta, setTextoRespuesta] =
    useState("");

  const [respuestaEditando, setRespuestaEditando] =
    useState(null);

  // Respuesta específica a la que estamos contestando
  const [respuestaPadre, setRespuestaPadre] =
    useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState("");

  const formularioRef = useRef(null);
  const formularioRespuestaRef = useRef(null);
  const listaRef = useRef(null);

  const versionRef = useRef(0);
  const usuarioActualRef = useRef(null);
  const perfilesRef = useRef(new Map());

  // ==========================================
  // AUTENTICACIÓN
  // ==========================================

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_evento, sesion) => {
        const nuevoUsuario = sesion?.user ?? null;
        const nuevoId = nuevoUsuario?.id ?? null;

        if (usuarioActualRef.current !== nuevoId) {
          usuarioActualRef.current = nuevoId;
          versionRef.current++;

          perfilesRef.current.clear();

          setOpiniones([]);
          setMiOpinion(null);
          setCantidades([0, 0, 0, 0, 0]);
          setTotalComentarios(0);
          setCargando(true);

          setCalificacion(0);
          setComentario("");
          setEditando(false);
          setEstrellaHover(0);

          setRespuestas({});
          setExpandidas({});
          setConteosRespuestas({});
          setCargandoRespuestas({});

          setRespondiendo(null);
          setRespuestaEditando(null);
          setRespuestaPadre(null);
          setTextoRespuesta("");

          setError("");
          setCargandoMas(false);
        }

        setUsuario(nuevoUsuario);
        setAuthLista(true);
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase]);

  // ==========================================
  // ABRIR LOGIN
  // ==========================================

  function abrirAuth() {
    window.dispatchEvent(
      new Event("misabor:abrir-auth")
    );
  }

  // ==========================================
  // RECUPERAR PERFILES
  // ==========================================

  const agregarPerfiles = useCallback(
    async (registros) => {
      const autores = [
        ...new Set(
          registros.map((r) => r.id_usuario)
        ),
      ];

      const cache = perfilesRef.current;
      const version = versionRef.current;

      await Promise.all(
        autores.map(async (id) => {
          if (cache.has(id)) return;

          const { data, error } = await supabase.rpc(
            "obtener_perfil_opinion",
            {
              p_id_usuario: id,
            }
          );

          if (error) {
            console.error(
              "Error de perfil:",
              error
            );
          }

          if (
            version === versionRef.current &&
            !error
          ) {
            cache.set(
              id,
              data?.[0] || {
                nombre: "Usuario de Mi Sabor",
                foto: null,
              }
            );
          }
        })
      );

      return registros.map((registro) => ({
        ...registro,
        perfil: cache.get(registro.id_usuario),
      }));
    },
    [supabase]
  );

  // ==========================================
  // CONTAR RESPUESTAS
  // ==========================================

  const cargarConteosRespuestas = useCallback(
    async (registros, version) => {
      const resultados = await Promise.all(
        registros.map(async (opinion) => {
          const { count, error } = await supabase
            .from("respuestas_opiniones")
            .select("id_respuesta", {
              count: "exact",
              head: true,
            })
            .eq("id_opinion", opinion.id_opinion);

          if (error) throw error;

          return [
            opinion.id_opinion,
            count || 0,
          ];
        })
      );

      if (version === versionRef.current) {
        setConteosRespuestas((anteriores) => ({
          ...anteriores,
          ...Object.fromEntries(resultados),
        }));
      }
    },
    [supabase]
  );

  // ==========================================
  // CONSULTAR BLOQUE DE COMENTARIOS
  // ==========================================

  const consultarComentarios = useCallback(
    async (numeroPagina) => {
      let consulta = supabase
        .from("opiniones")
        .select("*")
        .eq("id_receta", idReceta)
        .not("comentario", "is", null)
        .neq("comentario", "")
        .order("fecha_creacion", {
          ascending: false,
        })
        .order("id_opinion", {
          ascending: false,
        });

      if (usuario?.id) {
        consulta = consulta.neq(
          "id_usuario",
          usuario.id
        );
      }

      const inicio = numeroPagina * LIMITE;

      const { data, error } = await consulta.range(
        inicio,
        inicio + LIMITE
      );

      if (error) throw error;

      return {
        registros: await agregarPerfiles(
          (data || []).slice(0, LIMITE)
        ),
        hayMas: (data || []).length > LIMITE,
      };
    },
    [
      supabase,
      idReceta,
      usuario?.id,
      agregarPerfiles,
    ]
  );

  // ==========================================
  // CARGAR OPINIONES Y ESTADÍSTICAS
  // ==========================================

  const cargarOpiniones = useCallback(async () => {
    const version = ++versionRef.current;

    setCargando(true);
    setError("");
    setPagina(0);
    setHayMas(false);

    setRespuestas({});
    setExpandidas({});
    setConteosRespuestas({});
    setCargandoRespuestas({});

    setRespondiendo(null);
    setRespuestaPadre(null);
    setRespuestaEditando(null);
    setTextoRespuesta("");

    try {
      const estadisticas = await Promise.all(
        [1, 2, 3, 4, 5].map(async (estrella) => {
          const { count, error } = await supabase
            .from("opiniones")
            .select("id_opinion", {
              count: "exact",
              head: true,
            })
            .eq("id_receta", idReceta)
            .eq("calificacion", estrella);

          if (error) throw error;

          return count || 0;
        })
      );

      const {
        count: cantidadComentarios,
        error: errorConteo,
      } = await supabase
        .from("opiniones")
        .select("id_opinion", {
          count: "exact",
          head: true,
        })
        .eq("id_receta", idReceta)
        .not("comentario", "is", null)
        .neq("comentario", "");

      if (errorConteo) throw errorConteo;

      let propia = null;

      if (usuario?.id) {
        const { data, error } = await supabase
          .from("opiniones")
          .select("*")
          .eq("id_receta", idReceta)
          .eq("id_usuario", usuario.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          const resultado = await agregarPerfiles([
            data,
          ]);

          propia = resultado[0];
        }
      }

      const bloque = await consultarComentarios(0);

      if (version !== versionRef.current) return;

      setCantidades(estadisticas);
      setTotalComentarios(cantidadComentarios || 0);
      setMiOpinion(propia);
      setOpiniones(bloque.registros);
      setHayMas(bloque.hayMas);

      await cargarConteosRespuestas(
        [
          ...(propia ? [propia] : []),
          ...bloque.registros,
        ],
        version
      );

    } catch (err) {
      console.error(
        "Error al cargar opiniones:",
        err
      );

      if (version === versionRef.current) {
        setError(
          "No se pudieron cargar las opiniones."
        );
      }

    } finally {
      if (version === versionRef.current) {
        setCargando(false);
      }
    }
  }, [
    supabase,
    idReceta,
    usuario?.id,
    agregarPerfiles,
    consultarComentarios,
    cargarConteosRespuestas,
  ]);

  useEffect(() => {
    if (idReceta && authLista) {
      cargarOpiniones();
    }

    return () => {
      versionRef.current++;
    };
  }, [idReceta, authLista, cargarOpiniones]);

  // ==========================================
  // CARGAR MÁS COMENTARIOS
  // ==========================================

  async function cargarMasComentarios() {
    if (cargandoMas || !hayMas) return;

    const version = versionRef.current;
    const siguiente = pagina + 1;

    setCargandoMas(true);
    setError("");

    try {
      const bloque =
        await consultarComentarios(siguiente);

      if (version !== versionRef.current) return;

      setOpiniones((anteriores) => {
        const registros = new Map(
          [...anteriores, ...bloque.registros].map(
            (opinion) => [
              opinion.id_opinion,
              opinion,
            ]
          )
        );

        return [...registros.values()];
      });

      setPagina(siguiente);
      setHayMas(bloque.hayMas);

      await cargarConteosRespuestas(
        bloque.registros,
        version
      );

    } catch (err) {
      console.error(err);

      if (version === versionRef.current) {
        setError(
          "No se pudieron cargar más comentarios."
        );
      }

    } finally {
      if (version === versionRef.current) {
        setCargandoMas(false);
      }
    }
  }

  // ==========================================
  // VALORACIÓN GENERAL
  // ==========================================

  const totalOpiniones = cantidades.reduce(
    (total, cantidad) => total + cantidad,
    0
  );

  const promedio =
    totalOpiniones > 0
      ? cantidades.reduce(
          (total, cantidad, indice) =>
            total + cantidad * (indice + 1),
          0
        ) / totalOpiniones
      : 0;

  const distribucion = [5, 4, 3, 2, 1].map(
    (numero) => ({
      numero,
      cantidad: cantidades[numero - 1],
      porcentaje:
        totalOpiniones > 0
          ? (cantidades[numero - 1] /
              totalOpiniones) *
            100
          : 0,
    })
  );

  // ==========================================
// COMPARTIR VALORACIÓN CON LA PÁGINA
// ==========================================

useEffect(() => {
  if (!cargando) {
    onValoracionChange?.({
      promedio,
      totalOpiniones,
    });
  }
}, [
  promedio,
  totalOpiniones,
  cargando,
  onValoracionChange,
]);

  // ==========================================
  // PUBLICAR O EDITAR OPINIÓN
  // ==========================================

  async function guardarOpinion(e) {
    e.preventDefault();

    if (!usuario) {
      abrirAuth();
      return;
    }

    if (
      guardando ||
      cargando ||
      calificacion < 1 ||
      calificacion > 5
    ) {
      return;
    }

    const idUsuario = usuario.id;

    setGuardando(true);
    setError("");

    try {
      // Evitar ocultar una conversación existente
      if (
        editando &&
        miOpinion &&
        !comentario.trim()
      ) {
        const { count, error } = await supabase
          .from("respuestas_opiniones")
          .select("id_respuesta", {
            count: "exact",
            head: true,
          })
          .eq(
            "id_opinion",
            miOpinion.id_opinion
          );

        if (error) throw error;

        if ((count || 0) > 0) {
          setError(
            "No puedes dejar vacío un comentario que ya tiene respuestas."
          );
          return;
        }
      }

      const datos = {
        calificacion,
        comentario: comentario.trim() || null,
      };

      let consulta;

      if (miOpinion && editando) {
        consulta = supabase
          .from("opiniones")
          .update(datos)
          .eq("id_opinion", miOpinion.id_opinion)
          .eq("id_usuario", idUsuario);

      } else if (!miOpinion) {
        consulta = supabase
          .from("opiniones")
          .insert({
            ...datos,
            id_usuario: idUsuario,
            id_receta: idReceta,
          });

      } else {
        return;
      }

      const { error } = await consulta
        .select("id_opinion")
        .single();

      if (error) throw error;

      if (
        usuarioActualRef.current !== idUsuario
      ) {
        return;
      }

      cancelarEdicion();

      await cargarOpiniones();

      listaRef.current?.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch (err) {
      console.error(err);

      if (
        usuarioActualRef.current === idUsuario
      ) {
        setError(
          err.code === "23505"
            ? "Ya tienes una valoración para esta receta."
            : "No se pudo guardar tu opinión."
        );
      }

    } finally {
      setGuardando(false);
    }
  }

  function iniciarEdicion() {
    if (!miOpinion || guardando) return;

    setCalificacion(miOpinion.calificacion);
    setComentario(miOpinion.comentario || "");
    setEditando(true);
    setEstrellaHover(0);
    setError("");
  }

  useEffect(() => {
    if (editando && formularioRef.current) {
      formularioRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [editando]);

  function cancelarEdicion() {
    setEditando(false);
    setCalificacion(0);
    setEstrellaHover(0);
    setComentario("");
  }

  // ==========================================
  // CARGAR RESPUESTAS
  // ==========================================

  async function cargarRespuestas(
    idOpinion,
    cantidad = LIMITE
  ) {
    const version = versionRef.current;

    setCargandoRespuestas((anteriores) => ({
      ...anteriores,
      [idOpinion]: true,
    }));

    try {
      // Recuperar por bloques para evitar
      // el límite de registros de Supabase
      const datos = [];
      let total = 0;
      const tamanoBloque = 100;

      for (
        let inicio = 0;
        inicio < cantidad;
        inicio += tamanoBloque
      ) {
        const fin = Math.min(
          inicio + tamanoBloque - 1,
          cantidad - 1
        );

        const { data, count, error } = await supabase
          .from("respuestas_opiniones")
          .select("*", {
            count: "exact",
          })
          .eq("id_opinion", idOpinion)
          .order("fecha_creacion", {
            ascending: true,
          })
          .order("id_respuesta", {
            ascending: true,
          })
          .range(inicio, fin);

        if (error) throw error;

        if (version !== versionRef.current) return;

        total = count || 0;

        datos.push(...(data || []));

        if (
          !data ||
          data.length < fin - inicio + 1 ||
          datos.length >= total
        ) {
          break;
        }
      }

      const registros =
        await agregarPerfiles(datos);

      if (version !== versionRef.current) return;

      // Crear un mapa para identificar
      // las respuestas padre ya cargadas
      const mapaRespuestas = new Map(
        registros.map((registro) => [
          String(registro.id_respuesta),
          registro,
        ])
      );

      // Buscar respuestas padre que todavía
      // no estén dentro de los registros cargados
      const padresFaltantes = [
        ...new Set(
          registros
            .filter(
              (registro) =>
                registro.id_respuesta_padre != null &&
                !mapaRespuestas.has(
                  String(
                    registro.id_respuesta_padre
                  )
                )
            )
            .map(
              (registro) =>
                registro.id_respuesta_padre
            )
        ),
      ];

      // Obtener los perfiles de los padres faltantes
      for (
        let inicio = 0;
        inicio < padresFaltantes.length;
        inicio += 100
      ) {
        const bloquePadres =
          padresFaltantes.slice(
            inicio,
            inicio + 100
          );

        const { data: padres, error } =
          await supabase
            .from("respuestas_opiniones")
            .select(
              "id_respuesta, id_usuario"
            )
            .eq("id_opinion", idOpinion)
            .in(
              "id_respuesta",
              bloquePadres
            );

        if (error) throw error;

        const padresConPerfil =
          await agregarPerfiles(padres || []);

        padresConPerfil.forEach((padre) => {
          mapaRespuestas.set(
            String(padre.id_respuesta),
            padre
          );
        });
      }

      // Añadir el nombre de la persona
      // a la que se está respondiendo
      const resultado = registros.map(
        (registro) => {
          const padre =
            registro.id_respuesta_padre != null
              ? mapaRespuestas.get(
                  String(
                    registro.id_respuesta_padre
                  )
                )
              : null;

          return {
            ...registro,
            nombreRespuestaPadre:
              padre?.perfil?.nombre || null,
          };
        }
      );

      if (version !== versionRef.current) return;

      setRespuestas((anteriores) => ({
        ...anteriores,
        [idOpinion]: resultado,
      }));

      setConteosRespuestas((anteriores) => ({
        ...anteriores,
        [idOpinion]: total,
      }));

    } catch (err) {
      console.error(
        "Error de respuestas:",
        err
      );

      if (version === versionRef.current) {
        setError(
          "No se pudieron cargar las respuestas."
        );
      }

    } finally {
      if (version === versionRef.current) {
        setCargandoRespuestas((anteriores) => ({
          ...anteriores,
          [idOpinion]: false,
        }));
      }
    }
  }

  // ==========================================
  // MOSTRAR U OCULTAR RESPUESTAS
  // ==========================================

  async function alternarRespuestas(idOpinion) {
    if (cargandoRespuestas[idOpinion]) return;

    const abrir = !expandidas[idOpinion];

    setExpandidas((anteriores) => ({
      ...anteriores,
      [idOpinion]: abrir,
    }));

    if (abrir) {
      await cargarRespuestas(
        idOpinion,
        Math.max(
          LIMITE,
          respuestas[idOpinion]?.length || 0
        )
      );

    } else if (respondiendo === idOpinion) {
      cancelarRespuesta();
    }
  }

  // ==========================================
  // INICIAR RESPUESTA
  // ==========================================

  function iniciarRespuesta(
    idOpinion,
    padre = null
  ) {
    if (!usuario) {
      abrirAuth();
      return;
    }

    if (guardando) return;

    setRespondiendo(idOpinion);
    setRespuestaPadre(padre);
    setRespuestaEditando(null);
    setTextoRespuesta("");
    setError("");

    // Si responde a otra respuesta,
    // mantener abierta la conversación
    if (padre) {
      setExpandidas((anteriores) => ({
        ...anteriores,
        [idOpinion]: true,
      }));
    }
  }

  function cancelarRespuesta() {
    setRespondiendo(null);
    setRespuestaPadre(null);
    setRespuestaEditando(null);
    setTextoRespuesta("");
  }

  // Desplazar el formulario a la zona visible
  // cuando se selecciona una respuesta
  useEffect(() => {
    if (
      respondiendo !== null &&
      formularioRespuestaRef.current
    ) {
      formularioRespuestaRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [
    respondiendo,
    respuestaPadre?.id_respuesta,
    respuestaEditando?.id_respuesta,
  ]);

  // ==========================================
  // EDITAR RESPUESTA
  // ==========================================

  function editarRespuesta(respuesta) {
    if (
      guardando ||
      respuesta.id_usuario !== usuario?.id
    ) {
      return;
    }

    setRespondiendo(respuesta.id_opinion);
    setRespuestaPadre(null);
    setRespuestaEditando(respuesta);
    setTextoRespuesta(respuesta.respuesta);
    setError("");
  }

  // ==========================================
  // GUARDAR RESPUESTA
  // ==========================================

  async function guardarRespuesta(e, idOpinion) {
    e.preventDefault();

    if (!usuario) {
      abrirAuth();
      return;
    }

    if (
      guardando ||
      !textoRespuesta.trim()
    ) {
      return;
    }

    const idUsuario = usuario.id;

    setGuardando(true);
    setError("");

    try {
      let consulta;

      if (respuestaEditando) {
        // Al editar solo modificamos el texto.
        // No cambiamos la respuesta padre.
        consulta = supabase
          .from("respuestas_opiniones")
          .update({
            respuesta: textoRespuesta.trim(),
          })
          .eq(
            "id_respuesta",
            respuestaEditando.id_respuesta
          )
          .eq("id_usuario", idUsuario)
          .eq("id_opinion", idOpinion);

      } else {
        // Publicar una respuesta nueva
        consulta = supabase
          .from("respuestas_opiniones")
          .insert({
            id_opinion: idOpinion,
            id_usuario: idUsuario,
            respuesta: textoRespuesta.trim(),

            // NULL si responde al comentario
            // original o ID si responde a otra
            // respuesta
            id_respuesta_padre:
              respuestaPadre?.id_respuesta ??
              null,
          });
      }

      const { error } = await consulta
        .select("id_respuesta")
        .single();

      if (error) throw error;

      if (
        usuarioActualRef.current !== idUsuario
      ) {
        return;
      }

      const estabaEditando =
        Boolean(respuestaEditando);

      cancelarRespuesta();

      setExpandidas((anteriores) => ({
        ...anteriores,
        [idOpinion]: true,
      }));

      const cantidadActual =
        respuestas[idOpinion]?.length || LIMITE;

      const {
        count: cantidadTotal,
        error: errorConteo,
      } = await supabase
        .from("respuestas_opiniones")
        .select("id_respuesta", {
          count: "exact",
          head: true,
        })
        .eq("id_opinion", idOpinion);

      if (
        usuarioActualRef.current !== idUsuario
      ) {
        return;
      }

      // Si se publica una respuesta nueva,
      // cargar hasta la última para mostrarla.
      // Al editar, conservar el bloque actual.
      await cargarRespuestas(
        idOpinion,
        estabaEditando
          ? Math.max(
              LIMITE,
              cantidadActual
            )
          : Math.max(
              LIMITE,
              cantidadActual,
              errorConteo
                ? (conteosRespuestas[idOpinion] ||
                    0) + 1
                : cantidadTotal || 0
            )
      );

    } catch (err) {
      console.error(
        "Error al guardar respuesta:",
        err
      );

      if (
        usuarioActualRef.current === idUsuario
      ) {
        setError(
          "No se pudo guardar la respuesta. Es posible que la respuesta original ya no esté disponible."
        );
      }

    } finally {
      setGuardando(false);
    }
  }

  // ==========================================
  // ELIMINAR COMENTARIOS Y RESPUESTAS
  // ==========================================

  function solicitarEliminarOpinion() {
    if (!miOpinion || guardando) return;

    eliminarRegistro(
      "opinion",
      miOpinion
    );
  }

  function solicitarEliminarRespuesta(respuesta) {
    if (
      guardando ||
      respuesta.id_usuario !== usuario?.id
    ) {
      return;
    }

    eliminarRegistro(
      "respuesta",
      respuesta
    );
  }

  async function eliminarRegistro(tipo, registro) {
    if (
      !usuario ||
      guardando ||
      registro.id_usuario !== usuario.id
    ) {
      return;
    }

    const idUsuario = usuario.id;

    setGuardando(true);
    setError("");

    try {
      const esOpinion = tipo === "opinion";

      const tabla = esOpinion
        ? "opiniones"
        : "respuestas_opiniones";

      const columna = esOpinion
        ? "id_opinion"
        : "id_respuesta";

      const { error } = await supabase
        .from(tabla)
        .delete()
        .eq(columna, registro[columna])
        .eq("id_usuario", idUsuario)
        .select(columna)
        .single();

      if (error) throw error;

      if (
        usuarioActualRef.current !== idUsuario
      ) {
        return;
      }

      if (esOpinion) {
        cancelarEdicion();
        cancelarRespuesta();

        await cargarOpiniones();

      } else {
        cancelarRespuesta();

        const idOpinion =
          registro.id_opinion;

        await cargarRespuestas(
          idOpinion,
          Math.max(
            LIMITE,
            respuestas[idOpinion]?.length || 0
          )
        );
      }

    } catch (err) {
      console.error(
        "Error al eliminar:",
        err
      );

      if (
        usuarioActualRef.current === idUsuario
      ) {
        setError(
          "No se pudo eliminar. Intenta nuevamente."
        );
      }

    } finally {
      setGuardando(false);
    }
  }

  // ==========================================
  // RENDERIZAR RESPUESTAS
  // ==========================================

  function renderRespuestas(opinion) {
    const idOpinion = opinion.id_opinion;

    const registros =
      respuestas[idOpinion] || [];

    const cantidad =
      conteosRespuestas[idOpinion] || 0;

    return (
      <div className="mt-4">

        {expandidas[idOpinion] && (
          <div className="mb-4 space-y-5 border-l-2 border-[#DCCBB5] pl-3 sm:pl-5">

            {registros.map((respuesta) => {
              const esPropia =
                respuesta.id_usuario ===
                usuario?.id;

              return (
                <div
                  key={respuesta.id_respuesta}
                  className="flex items-start gap-2.5"
                >

                  {/* FOTO DEL USUARIO */}

                  <AvatarUsuario
                    perfil={respuesta.perfil}
                    pequeno
                  />

                  <div className="min-w-0 flex-1">

                    {/* NOMBRE DEL USUARIO */}

                    <div className="flex flex-wrap items-center gap-2">

                      <span className="text-sm font-semibold text-[#603B2A]">
                        {respuesta.perfil?.nombre ||
                          "Usuario de Mi Sabor"}
                      </span>

                      {esPropia && (
                        <span className="rounded-full bg-[#EADBC5] px-2 py-0.5 text-[10px] text-[#805039]">
                          Tú
                        </span>
                      )}

                    </div>

                    {/* FECHA */}

                    <FechaPublicacion
                      registro={respuesta}
                    />

                    {/* PERSONA A LA QUE RESPONDE */}

                    {respuesta.id_respuesta_padre !=
                      null && (

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[#927054]">

                        <Icono
                          tipo="respuestaPadre"
                          size={13}
                        />

                        <span>
                          En respuesta a{" "}

                          <strong className="font-semibold text-[#805039]">
                            {respuesta.nombreRespuestaPadre ||
                              "Usuario de Mi Sabor"}
                          </strong>
                        </span>

                      </div>

                    )}

                    {/* CONTENIDO */}

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#765D4E]">
                      {respuesta.respuesta}
                    </p>

                    {/* BOTONES DE ACCIÓN */}

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">

                      {/* RESPONDER A UNA RESPUESTA */}

                      <BotonAccion
                        tipo="responder"
                        disabled={guardando}
                        onClick={() =>
                          iniciarRespuesta(
                            idOpinion,
                            respuesta
                          )
                        }
                      >
                        Responder
                      </BotonAccion>

                      {/* ACCIONES DEL PROPIETARIO */}

                      {esPropia && (
                        <>

                          <BotonAccion
                            tipo="editar"
                            disabled={guardando}
                            onClick={() =>
                              editarRespuesta(
                                respuesta
                              )
                            }
                          >
                            Editar
                          </BotonAccion>

                          <BotonAccion
                            tipo="eliminar"
                            disabled={guardando}
                            onClick={() =>
                              solicitarEliminarRespuesta(
                                respuesta
                              )
                            }
                          >
                            Eliminar
                          </BotonAccion>

                        </>
                      )}

                    </div>

                  </div>

                </div>
              );
            })}

            {/* CARGANDO RESPUESTAS */}

            {cargandoRespuestas[idOpinion] && (
              <p className="text-xs text-[#927054]">
                Cargando respuestas...
              </p>
            )}

            {/* CARGAR MÁS RESPUESTAS */}

            {!cargandoRespuestas[idOpinion] &&
              registros.length < cantidad && (

              <button
                type="button"
                disabled={guardando}
                onClick={() =>
                  cargarRespuestas(
                    idOpinion,
                    registros.length + LIMITE
                  )
                }
                className="cursor-pointer text-xs font-semibold text-[#805039] hover:underline"
              >
                Ver más respuestas
              </button>

            )}

          </div>
        )}

        {/* ==================================
            FORMULARIO DE RESPUESTA
        ================================== */}

        {respondiendo === idOpinion && (

          <form
            ref={formularioRespuestaRef}
            onSubmit={(e) =>
              guardarRespuesta(e, idOpinion)
            }
            className="mt-4 rounded-xl border border-[#DCCBB5] bg-[#FFFDF9] p-3"
          >

            {/* ENCABEZADO DEL FORMULARIO */}

            <div className="mb-3 flex items-center justify-between gap-2">

              <p className="text-xs text-[#927054]">

                {respuestaEditando ? (

                  <span className="font-semibold text-[#805039]">
                    Editar tu respuesta
                  </span>

                ) : (

                  <>
                    Respondiendo a{" "}

                    <span className="font-semibold text-[#805039]">
                      {respuestaPadre?.perfil?.nombre ||
                        opinion.perfil?.nombre ||
                        "Usuario de Mi Sabor"}
                    </span>
                  </>

                )}

              </p>

              <button
                type="button"
                disabled={guardando}
                onClick={cancelarRespuesta}
                aria-label="Cerrar formulario"
                className="cursor-pointer text-[#927054] hover:text-[#603B2A]"
              >
                <Icono
                  tipo="cerrar"
                  size={16}
                />
              </button>

            </div>

            {/* CAMPO DE RESPUESTA */}

            <textarea
              autoFocus
              value={textoRespuesta}
              disabled={guardando}
              onChange={(e) =>
                setTextoRespuesta(
                  e.target.value
                )
              }
              maxLength={1000}
              rows={3}
              placeholder="Escribe una respuesta..."
              aria-label="Escribe una respuesta"
              className="w-full resize-y rounded-xl border border-[#DDCBB5] bg-[#FAF6EA] p-3 text-sm text-[#603B2A] outline-none focus:border-[#805039]"
            />

            <div className="mt-1 text-right text-[11px] text-[#927054]">
              {textoRespuesta.length}/1000
            </div>

            {/* BOTONES DEL FORMULARIO */}

            <div className="mt-3 flex flex-wrap justify-end gap-3">

              <button
                type="button"
                disabled={guardando}
                onClick={cancelarRespuesta}
                className="cursor-pointer px-3 text-xs font-semibold text-[#805039]"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  guardando ||
                  !textoRespuesta.trim()
                }
                className="cursor-pointer rounded-full bg-[#805039] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#603B2A] disabled:opacity-50"
              >
                {guardando
                  ? "Guardando..."
                  : respuestaEditando
                    ? "Guardar cambios"
                    : "Responder"}
              </button>

            </div>

          </form>

        )}

      </div>
    );
  }

  // ==========================================
  // RENDERIZAR COMENTARIO
  // ==========================================

  function renderOpinion(
    opinion,
    propia = false
  ) {
    const idOpinion = opinion.id_opinion;

    const cantidad =
      conteosRespuestas[idOpinion] || 0;

    return (
      <article
        key={idOpinion}
        className={
          propia
            ? "mb-4 rounded-2xl border border-[#E2D3BC] bg-[#F0E5D1] p-4"
            : "border-b border-[#E2D4BF] py-5"
        }
      >

        {/* ETIQUETA DE OPINIÓN PROPIA */}

        {propia && (
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-[#927054]">

            <Icono
              tipo="fijado"
              size={15}
            />

            Tu opinión

          </div>
        )}

        <div className="flex items-start gap-3">

          <AvatarUsuario
            perfil={opinion.perfil}
          />

          <div className="min-w-0 flex-1">

            {/* NOMBRE Y FECHA */}

            <div className="flex flex-wrap items-center justify-between gap-2">

              <div className="flex flex-wrap items-center gap-2">

                <h4 className="font-semibold text-[#603B2A]">
                  {opinion.perfil?.nombre ||
                    "Usuario de Mi Sabor"}
                </h4>

                {propia && (
                  <span className="rounded-full bg-[#E3D1B7] px-2 py-0.5 text-xs text-[#805039]">
                    Tú
                  </span>
                )}

              </div>

              <FechaPublicacion
                registro={opinion}
              />

            </div>

            {/* VALORACIÓN */}

            <div className="mb-3 mt-2">

              <Estrellas
                valor={opinion.calificacion}
                size={18}
              />

            </div>

            {/* COMENTARIO */}

            {opinion.comentario?.trim() ? (

              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#765D4E]">
                {opinion.comentario}
              </p>

            ) : (

              <p className="text-sm italic text-[#927054]">
                Valoraste esta receta sin escribir
                un comentario.
              </p>

            )}

            {/* ACCIONES DEL COMENTARIO */}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">

              {propia && !editando && (
                <>

                  <BotonAccion
                    tipo="editar"
                    disabled={guardando}
                    onClick={iniciarEdicion}
                  >
                    Editar
                  </BotonAccion>

                  <BotonAccion
                    tipo="eliminar"
                    disabled={guardando}
                    onClick={
                      solicitarEliminarOpinion
                    }
                  >
                    Eliminar
                  </BotonAccion>

                </>
              )}

              {/* RESPONDER AL COMENTARIO ORIGINAL */}

              {opinion.comentario?.trim() && (

                <BotonAccion
                  tipo="responder"
                  disabled={guardando}
                  onClick={() =>
                    iniciarRespuesta(
                      idOpinion,
                      null
                    )
                  }
                >
                  Responder
                </BotonAccion>

              )}

              {/* MOSTRAR U OCULTAR RESPUESTAS */}

              {(cantidad > 0 ||
                expandidas[idOpinion]) && (

                <BotonAccion
                  tipo={
                    expandidas[idOpinion]
                      ? "arriba"
                      : "abajo"
                  }
                  disabled={
                    guardando ||
                    cargandoRespuestas[idOpinion]
                  }
                  onClick={() =>
                    alternarRespuestas(
                      idOpinion
                    )
                  }
                >
                  {expandidas[idOpinion]
                    ? "Ocultar respuestas"
                    : `Ver ${cantidad} ${
                        cantidad === 1
                          ? "respuesta"
                          : "respuestas"
                      }`}
                </BotonAccion>

              )}

            </div>

            {/* CONVERSACIÓN */}

            {renderRespuestas(opinion)}

          </div>

        </div>

      </article>
    );
  }

  const textosValoracion = [
    "",
    "Mala",
    "Regular",
    "Buena",
    "Muy buena",
    "¡Excelente!",
  ];

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (
    <section
      id="opiniones"
      className="border-t border-[#E9DFD0] bg-[#FAF6EA] py-14 md:py-16"
    >

      <div className="mx-auto max-w-6xl px-6">

        {/* ENCABEZADO */}

        <div className="mb-10 text-center">

          <div className="mb-3 flex justify-center">
            <Estrella
              activa
              size={35}
            />
          </div>

          <h2 className="titulo text-3xl font-bold text-[#5A3322] md:text-4xl">
            Opiniones de la comunidad
          </h2>

          <p className="mt-3 text-sm text-[#765D4E] md:text-base">
            Cada experiencia cuenta. ¡Comparte la tuya!
          </p>

        </div>

        {/* ÚNICAMENTE MENSAJES DE ERROR */}

        {error && (

          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >

            {error}

            <button
              type="button"
              onClick={() => setError("")}
              className="ml-3 cursor-pointer underline"
            >
              Cerrar
            </button>

            {error ===
              "No se pudieron cargar las opiniones." && (

              <button
                type="button"
                onClick={cargarOpiniones}
                className="ml-3 cursor-pointer underline"
              >
                Reintentar
              </button>

            )}

          </div>

        )}

        {/* ESTADO DE CARGA */}

        {cargando ? (

          <div className="py-10 text-center">

            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[#E8DCC8] border-t-[#805039]" />

            <p className="text-sm text-[#805039]">
              Cargando opiniones...
            </p>

          </div>

        ) : (

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] lg:gap-10">

            {/* ==========================
                COLUMNA IZQUIERDA
            ========================== */}

            <aside className="min-w-0">

              <div className="rounded-[24px] border border-[#E2D3BC] bg-[#F0E5D1] p-6">

                <h3 className="titulo mb-6 text-center text-xl font-bold text-[#603B2A]">
                  Valoración general
                </h3>

                <div className="flex flex-col items-center">

                  <div className="flex items-baseline gap-1">

                    <span className="titulo text-6xl font-bold text-[#603B2A]">
                      {totalOpiniones > 0
                        ? promedio.toFixed(1)
                        : "—"}
                    </span>

                    <span className="text-xl text-[#927054]">
                      / 5
                    </span>

                  </div>

                  <div className="mb-3 mt-4">

                    <Estrellas
                      valor={promedio}
                      size={25}
                    />

                  </div>

                  <p className="text-sm text-[#805039]">

                    {totalOpiniones}{" "}

                    {totalOpiniones === 1
                      ? "valoración"
                      : "valoraciones"}

                  </p>

                </div>

                <div className="my-6 border-t border-[#DCCBB1]" />

                {/* DISTRIBUCIÓN DE ESTRELLAS */}

                <div className="space-y-4">

                  {distribucion.map((item) => (

                    <div
                      key={item.numero}
                      className="flex items-center gap-2"
                    >

                      <span className="w-3 text-sm text-[#805039]">
                        {item.numero}
                      </span>

                      <Estrella
                        activa
                        size={16}
                      />

                      <div
                        role="progressbar"
                        aria-label={`${item.numero} estrellas`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(
                          item.porcentaje
                        )}
                        className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#DDCEB5]"
                      >

                        <div
                          className="h-full rounded-full bg-[#C99243] transition-all duration-500"
                          style={{
                            width: `${item.porcentaje}%`,
                          }}
                        />

                      </div>

                      <span className="w-8 text-right text-xs text-[#805039]">
                        {item.cantidad}
                      </span>

                    </div>

                  ))}

                </div>

              </div>

              {usuario && miOpinion && (

                <p className="mt-4 text-center text-sm text-[#927054]">
                  ✓ Ya valoraste esta receta.
                </p>

              )}

            </aside>

            {/* ==========================
                COLUMNA DERECHA
            ========================== */}

            <div className="min-w-0">

              {/* SIN SESIÓN */}

              {!usuario && (

                <div className="mb-7 rounded-[24px] border border-[#E9DFD0] bg-[#FFFDF9] p-6 text-center">

                  <h3 className="titulo text-2xl font-bold text-[#603B2A]">
                    ¿Ya preparaste esta receta?
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#765D4E]">
                    Inicia sesión para compartir tu
                    experiencia y participar en las
                    conversaciones.
                  </p>

                  <button
                    type="button"
                    onClick={abrirAuth}
                    className="mt-5 cursor-pointer rounded-full bg-[#805039] px-7 py-3 text-sm font-semibold text-white hover:bg-[#603B2A]"
                  >
                    Iniciar sesión
                  </button>

                </div>

              )}

              {/* ==========================
                  FORMULARIO DE VALORACIÓN
              ========================== */}

              {usuario &&
                (!miOpinion || editando) && (

                <form
                  ref={formularioRef}
                  onSubmit={guardarOpinion}
                  className="mb-7 rounded-[24px] border border-[#E2D3BC] bg-[#FFFDF9] p-6"
                >

                  <h3 className="titulo text-2xl font-bold text-[#603B2A]">
                    {editando
                      ? "Editar mi opinión"
                      : "¿Qué te pareció esta receta?"}
                  </h3>

                  <p className="mb-3 mt-3 text-sm text-[#927054]">
                    Selecciona una valoración
                  </p>

                  {/* ESTRELLAS INTERACTIVAS */}

                  <div
                    className="mb-5 flex flex-wrap items-center gap-1"
                    onMouseLeave={() =>
                      setEstrellaHover(0)
                    }
                  >

                    {[1, 2, 3, 4, 5].map(
                      (numero) => (

                        <button
                          key={numero}
                          type="button"
                          disabled={guardando}
                          aria-label={`${numero} estrellas`}
                          aria-pressed={
                            calificacion === numero
                          }
                          onMouseEnter={() =>
                            setEstrellaHover(numero)
                          }
                          onClick={() =>
                            setCalificacion(numero)
                          }
                          className="cursor-pointer p-1 transition-transform hover:scale-110"
                        >

                          <Estrella
                            activa={
                              numero <=
                              (estrellaHover ||
                                calificacion)
                            }
                            size={32}
                          />

                        </button>

                      )
                    )}

                    <span className="ml-2 text-sm font-semibold text-[#805039]">
                      {
                        textosValoracion[
                          estrellaHover ||
                            calificacion
                        ]
                      }
                    </span>

                  </div>

                  {/* CAMPO DE COMENTARIO */}

                  <label
                    htmlFor="comentario-receta"
                    className="mb-3 block text-sm font-semibold text-[#603B2A]"
                  >

                    Cuéntanos tu experiencia

                    <span className="ml-1 font-normal text-[#927054]">
                      (opcional)
                    </span>

                  </label>

                  <textarea
                    id="comentario-receta"
                    value={comentario}
                    disabled={guardando}
                    onChange={(e) =>
                      setComentario(
                        e.target.value
                      )
                    }
                    maxLength={1000}
                    rows={3}
                    placeholder="¿Cómo te quedó la receta?"
                    className="w-full resize-y rounded-2xl border border-[#DDCBB5] bg-[#FAF6EA] p-4 text-sm text-[#603B2A] outline-none focus:border-[#805039]"
                  />

                  <div className="mt-2 text-right text-xs text-[#927054]">
                    {comentario.length}/1000
                  </div>

                  {/* BOTONES DE VALORACIÓN */}

                  <div className="mt-4 flex flex-wrap justify-end gap-3">

                    {editando && (

                      <button
                        type="button"
                        disabled={guardando}
                        onClick={cancelarEdicion}
                        className="cursor-pointer px-4 py-3 text-sm font-semibold text-[#805039]"
                      >
                        Cancelar
                      </button>

                    )}

                    <button
                      type="submit"
                      disabled={
                        guardando ||
                        calificacion === 0
                      }
                      className="cursor-pointer rounded-full bg-[#805039] px-7 py-3 text-sm font-semibold text-white hover:bg-[#603B2A] disabled:opacity-50"
                    >

                      {guardando
                        ? "Guardando..."
                        : editando
                          ? "Guardar cambios"
                          : "Publicar opinión"}

                    </button>

                  </div>

                </form>

              )}

              {/* ENCABEZADO DE COMENTARIOS */}

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2D4BF] pb-4">

                <h3 className="titulo text-2xl font-bold text-[#603B2A]">
                  Comentarios ({totalComentarios})
                </h3>

                <span className="text-xs text-[#927054]">
                  Más recientes
                </span>

              </div>

              {/* ==========================
                  DESPLAZAMIENTO INTERNO
              ========================== */}

              <div
                ref={listaRef}
                tabIndex={0}
                role="region"
                aria-label="Lista de comentarios"
                className="comentarios-scroll max-h-[520px] overflow-y-auto overscroll-contain pr-3 md:pr-5"
              >

                {/* COMENTARIO PROPIO PRIMERO */}

                {miOpinion &&
                  renderOpinion(
                    miOpinion,
                    true
                  )}

                {/* COMENTARIOS DE LA COMUNIDAD */}

                {miOpinion &&
                  opiniones.length > 0 && (

                  <div className="mb-1 mt-5 text-xs font-semibold uppercase tracking-wider text-[#927054]">
                    Opiniones de la comunidad
                  </div>

                )}

                {opiniones.map((opinion) =>
                  renderOpinion(opinion)
                )}

                {/* SIN COMENTARIOS */}

                {totalComentarios === 0 && (

                  <div className="rounded-2xl border border-dashed border-[#DCCBB5] bg-[#F5EEE1] px-5 py-10 text-center">

                    <div className="mb-4 flex justify-center text-[#B5987A]">

                      <Icono
                        tipo="comentario"
                        size={40}
                      />

                    </div>

                    <h4 className="titulo text-xl font-bold text-[#805039]">
                      Aún no hay comentarios
                    </h4>

                    <p className="mt-2 text-sm text-[#927054]">
                      ¡Sé la primera persona en
                      compartir su experiencia!
                    </p>

                  </div>

                )}

                {/* CARGAR MÁS COMENTARIOS */}

                {hayMas && (

                  <div className="py-6 text-center">

                    <button
                      type="button"
                      disabled={
                        cargandoMas ||
                        guardando
                      }
                      onClick={cargarMasComentarios}
                      className="cursor-pointer rounded-full border border-[#DCCBB5] px-6 py-2.5 text-sm font-semibold text-[#805039] transition-colors hover:bg-[#F0E5D1] disabled:opacity-50"
                    >

                      {cargandoMas
                        ? "Cargando..."
                        : "Ver más comentarios"}

                    </button>

                  </div>

                )}

              </div>

            </div>

          </div>

        )}

      </div>

      {/* ==================================
          ESTILO DE LA BARRA DE SCROLL
      ================================== */}

      <style jsx>{`
        .comentarios-scroll {
          scrollbar-width: thin;
          scrollbar-color: #c4aa8c #eee4d5;
        }

        .comentarios-scroll::-webkit-scrollbar {
          width: 7px;
        }

        .comentarios-scroll::-webkit-scrollbar-track {
          background: #eee4d5;
          border-radius: 20px;
        }

        .comentarios-scroll::-webkit-scrollbar-thumb {
          background: #c4aa8c;
          border-radius: 20px;
        }

        .comentarios-scroll::-webkit-scrollbar-thumb:hover {
          background: #a88968;
        }
      `}</style>

    </section>
  );
}