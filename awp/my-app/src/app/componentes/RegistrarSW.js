'use client'

import { useEffect, useState } from 'react'
import { createClient } from '../base/supabase'
import { agregarValoraciones } from '../base/valoraciones'
import {
  obtenerRecetas,
  obtenerRecetasExplorar,
  obtenerCategorias,
  obtenerRecetaPorId,
} from '../actions/recetasAction'
import { obtenerMisRecetas, obtenerRecetasComunidad } from '../actions/misRecetasAction'

const MAX_DETALLES = 60                    // recetas con detalle listo offline
const INTERVALO_PRECARGA = 5 * 60 * 1000   // no repetir antes de 5 min

// Misma consulta que app/favoritos/page.js: la URL debe ser idéntica
// para que el Service Worker reconozca la copia sin conexión.
const SELECT_FAVORITOS =
  'id_favorito,id_receta,fecha,recetas(id_receta,id_categoria,nombre,descripcion,imagen,dificultad,porciones,tiempo,ingredientes,instrucciones,consejos)'

const ids = (lista) => (Array.isArray(lista) ? lista.map((r) => r?.id_receta) : []).filter(Boolean)

// Con conexión, pide lo mismo que piden las pantallas para que el
// Service Worker lo deje guardado: inicio, explorar, comunidad,
// mis recetas, favoritos y el detalle de cada receta.
async function precargarOffline(supabase) {
  try {
    const ultima = Number(sessionStorage.getItem('precarga-offline') || 0)
    if (Date.now() - ultima < INTERVALO_PRECARGA) return
    sessionStorage.setItem('precarga-offline', String(Date.now()))
  } catch {}

  const {
    data: { session },
  } = await supabase.auth.getSession()
  const usuario = session?.user

  const prioridad = [] // primero lo del usuario, luego el resto

  // 1) Favoritos (misma consulta + valoraciones que usa la página)
  if (usuario) {
    try {
      const { data, error } = await supabase
        .from('favoritos')
        .select(SELECT_FAVORITOS)
        .eq('id_usuario', usuario.id)
        .order('fecha', { ascending: false })

      if (!error) {
        const guardadas = (data || []).filter((f) => f.recetas).map((f) => ({
          ...f.recetas,
          id_favorito: f.id_favorito,
          fecha_favorito: f.fecha,
        }))
        await agregarValoraciones(supabase, guardadas)
        prioridad.push(...ids(guardadas))
      }
    } catch {}

    // 2) Mis recetas
    try {
      prioridad.push(...ids(await obtenerMisRecetas()))
    } catch {}
  }

  // 3) Inicio, categorías, explorar y comunidad
  const [inicio, , explorar, comunidad] = await Promise.allSettled([
    obtenerRecetas(),
    obtenerCategorias(),
    obtenerRecetasExplorar(),
    obtenerRecetasComunidad(),
  ])
  const resto = [inicio, explorar, comunidad].flatMap((r) =>
    r.status === 'fulfilled' ? ids(r.value) : []
  )

  // 4) Detalle de cada receta. El id va como texto porque así lo manda
  // app/receta/page.js (viene de la URL) y la copia se busca por argumentos.
  const todas = [...new Set([...prioridad, ...resto])].slice(0, MAX_DETALLES)
  for (const id of todas) {
    if (!navigator.onLine) break
    try {
      await obtenerRecetaPorId(String(id))
    } catch {}
  }
}

export default function RegistrarSW() {
  const [sinConexion, setSinConexion] = useState(false)

  // Registro del Service Worker
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('Service Worker registrado con éxito en:', registration.scope)
        })
        .catch((error) => {
          console.error('Error al registrar el Service Worker:', error)
        })
    }
  }, [])

  // Precarga de datos y limpieza al cerrar sesión
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return

    const supabase = createClient()
    let activo = true

    const lanzarPrecarga = () => {
      if (!activo || !navigator.onLine) return
      navigator.serviceWorker.ready.then(() => {
        setTimeout(() => activo && precargarOffline(supabase).catch(() => {}), 2000)
      })
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT' && navigator.onLine) {
        // Borra los datos guardados para que no los vea otro usuario
        navigator.serviceWorker.controller?.postMessage({ tipo: 'LIMPIAR_DATOS' })
        try {
          sessionStorage.removeItem('precarga-offline')
        } catch {}
      }
      if (evento === 'SIGNED_IN') {
        try {
          sessionStorage.removeItem('precarga-offline')
        } catch {}
        lanzarPrecarga()
      }
    })

    lanzarPrecarga()
    window.addEventListener('online', lanzarPrecarga)

    return () => {
      activo = false
      subscription.unsubscribe()
      window.removeEventListener('online', lanzarPrecarga)
    }
  }, [])

  // Aviso en pantalla cuando se pierde o regresa el internet
  useEffect(() => {
    const actualizar = () => setSinConexion(!navigator.onLine)
    actualizar()
    window.addEventListener('online', actualizar)
    window.addEventListener('offline', actualizar)
    return () => {
      window.removeEventListener('online', actualizar)
      window.removeEventListener('offline', actualizar)
    }
  }, [])

  if (!sinConexion) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        background: '#603B2A',
        color: '#FAF6EA',
        padding: '8px 16px',
        borderRadius: 999,
        fontSize: 14,
        zIndex: 9999,
      }}
    >
      Sin conexión: mostrando contenido guardado
    </div>
  )
}