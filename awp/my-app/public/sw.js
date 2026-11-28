// Mismos nombres de caché que tu versión original (no se borra lo ya guardado)
const CACHE_NAME = 'recetas-app-v1';
const IMAGE_CACHE_NAME = 'recetas-imagenes-v1';
const DATA_CACHE_NAME = 'recetas-datos-v1';

// Páginas que se guardan al instalar (explorar y comunidad incluidas;
// comunidad es una pestaña de /recetas)
const STATIC_ASSETS = [
  '/',
  '/explorar',
  '/recetas',
  '/favoritos',
  '/perfil',
  '/receta',
  '/logonuevo.png',
  '/fondonuevo.jpg',
];

// guarda las páginas principales
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Cacheando recursos estáticos');
      // si una ruta falla, las demás se guardan igual
      return Promise.allSettled(STATIC_ASSETS.map((ruta) => guardarRuta(cache, ruta)));
    })
  );
  self.skipWaiting();
});

// NUEVO: además del HTML guarda los .js/.css/fuentes que usa cada página,
// para que una página que nunca se abrió también arranque sin conexión.
async function guardarRuta(cache, ruta) {
  // Imágenes y otros archivos: se guardan tal cual
  if (!/^\/[a-z]*$/i.test(ruta)) {
    return cache.add(ruta);
  }

  const respuesta = await fetch(ruta, { credentials: 'same-origin' });
  if (!respuesta.ok) return;

  // Una respuesta con redirección no sirve para navegar
  if (!respuesta.redirected) {
    await cache.put(ruta, respuesta.clone());
  }

  const html = await respuesta.text();
  const patron = /\/_next\/static\/[^"'\\\s)<>]+?\.(?:js|css|woff2?)(?:\?[^"'\\\s)<>]*)?/g;
  const archivos = new Set(html.match(patron) || []);
  await Promise.allSettled([...archivos].map((a) => cache.add(a)));
}

// borra cachés viejas
self.addEventListener('activate', (event) => {
  console.log('[SW] Activando Service Worker...');
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres.map((nombre) => {
          if (nombre !== CACHE_NAME && nombre !== IMAGE_CACHE_NAME && nombre !== DATA_CACHE_NAME) {
            console.log('[SW] Borrando caché antigua:', nombre);
            return caches.delete(nombre);
          }
        })
      )
    )
  );
  self.clients.claim();
});

// NUEVO: al cerrar sesión la app pide borrar los datos guardados,
// para que no los vea el siguiente usuario.
self.addEventListener('message', (event) => {
  if (event.data && event.data.tipo === 'LIMPIAR_DATOS') {
    event.waitUntil(caches.delete(DATA_CACHE_NAME));
  }
});

// manejo de peticiones
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request.url.startsWith('http')) return;
  const url = new URL(request.url);

  // Datos de recetas: Server Actions de Next
  if (request.method === 'POST' && request.headers.has('Next-Action')) {
    event.respondWith(manejarAccion(request));
    return;
  }

  if (request.method !== 'GET') return;

  // primero caché, si no está la busca en la red
  if (
    url.pathname.startsWith('/_next/image') ||
    url.pathname.startsWith('/storage/v1/')
  ) {
    event.respondWith(
      caches.match(request).then((guardada) => {
        if (guardada) {
          console.log('[SW] Imagen entregada desde caché:', request.url);
          return guardada;
        }
        return fetch(request)
          .then((respuesta) => {
            if (respuesta && (respuesta.status === 200 || respuesta.type === 'opaque')) {
              const copia = respuesta.clone();
              caches.open(IMAGE_CACHE_NAME).then((cache) => cache.put(request, copia));
            }
            return respuesta;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  if (url.hostname.includes('supabase.co')) {
    const esDatos = url.pathname.startsWith('/rest/v1/');
    // NUEVO: el usuario actual. Sin esto, sin red getUser() falla y las
    // páginas creen que no hay sesión (el perfil incluso redirige a "/").
    const esUsuario = url.pathname === '/auth/v1/user';
    if (!esDatos && !esUsuario) return;
    event.respondWith(redPrimero(request, DATA_CACHE_NAME, esUsuario));
    return;
  }

  event.respondWith(
    redPrimero(request, CACHE_NAME).catch(async () => {
      // Si la página nunca se visitó, mostramos la raíz
      if (request.mode === 'navigate') {
        const pagina = await caches.match(url.pathname, { ignoreSearch: true, ignoreVary: true });
        return pagina || caches.match('/');
      }
      return Response.error();
    })
  );
});

// intenta la red, guarda copia; si falla usa la caché
function redPrimero(request, nombreCache, borrarSiNoAutorizado = false) {
  return fetch(request)
    .then((respuesta) => {
      if (respuesta && respuesta.status === 200 && !respuesta.redirected) {
        const copia = respuesta.clone();
        caches.open(nombreCache).then((cache) => cache.put(request, copia));
      } else if (
        borrarSiNoAutorizado &&
        respuesta &&
        (respuesta.status === 401 || respuesta.status === 403)
      ) {
        // Con conexión y sin sesión válida: no dejar al usuario viejo guardado
        caches.open(nombreCache).then((cache) => cache.delete(request));
      }
      return respuesta;
    })
    .catch(async () => {
      console.log('[SW] Sin red, entregando desde caché:', request.url);
      const guardada = await caches.match(request, { ignoreVary: true });
      if (guardada) return guardada;
      throw new Error('No hay copia guardada');
    });
}

async function manejarAccion(request) {
  const cuerpo = await request.clone().text();
  const llave = new Request(
    new URL(request.url).origin + '/accion/' + request.headers.get('Next-Action') + '/' + encodeURIComponent(cuerpo)
  );

  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) {
      const copia = respuesta.clone();
      const texto = await copia.text();
      if (!/"(ok|success)"\s*:/.test(texto)) {
        const cache = await caches.open(DATA_CACHE_NAME);
        await cache.put(llave, new Response(texto, { headers: { 'Content-Type': 'text/x-component' } }));
      }
    }
    return respuesta;
  } catch {
    console.log('[SW] Sin red, datos entregados desde caché');
    return (await caches.match(llave)) || Response.error();
  }
}