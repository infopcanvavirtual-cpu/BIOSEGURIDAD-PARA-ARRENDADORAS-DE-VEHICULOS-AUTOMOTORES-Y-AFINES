"use strict";
/*
 * Conexión del curso con el backend cuando se abre desde Moodle (LTI).
 * El backend redirige a index.html#sesion=<token>; aquí se guarda el token en sessionStorage
 * (dura mientras la pestaña o el iframe esté abierto) y se usa en las llamadas a /api.
 * Si el curso se abre fuera de Moodle (GitHub Pages, Live Server), no hace nada.
 */
(() => {
  const CLAVE = "infop.sesion";
  let token = null;

  try {
    const delHash = new URLSearchParams(location.hash.slice(1)).get("sesion");
    if (delHash) {
      sessionStorage.setItem(CLAVE, delHash);
      history.replaceState(null, "", location.pathname + location.search);
    }
    token = sessionStorage.getItem(CLAVE);
  } catch { /* almacenamiento bloqueado: el curso funciona sin backend */ }

  let datos = null;
  if (token) {
    try { datos = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); }
    catch { token = null; }
    if (datos?.exp && datos.exp * 1000 < Date.now()) { token = null; datos = null; }
  }

  // Raíz del sitio: el curso vive en /curso/ dentro del backend.
  const raiz = location.pathname.includes("/curso/") ? location.pathname.slice(0, location.pathname.indexOf("/curso/")) : "";

  async function api(ruta, opciones = {}) {
    if (!token) throw new Error("Sin sesión de Moodle");
    const res = await fetch(raiz + "/api" + ruta, {
      ...opciones,
      headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json", ...(opciones.headers || {}) },
    });
    const cuerpo = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(cuerpo.error || ("Error " + res.status)), { estado: res.status });
    return cuerpo;
  }

  window.INFOPLti = {
    activa: () => Boolean(token),
    // Identifica al alumno para separar el avance guardado en el navegador de cada persona.
    usuario: () => datos?.sub ?? null,
    nombre: () => datos?.nombre ?? "",
    api,
  };
})();
