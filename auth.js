
/* =========================================
   ALERTA360 - CONTROL DE SESIONES
   Roles: Administrador y Cliente
========================================= */

// ---------- Obtener sesión actual ----------

function sesionActual() {
  try {
    const datos = localStorage.getItem("sesion");

    if (!datos) return null;

    const sesion = JSON.parse(datos);

    if (
      !sesion ||
      typeof sesion !== "object" ||
      typeof sesion.correo !== "string" ||
      typeof sesion.nombre !== "string" ||
      !sesion.correo.trim() ||
      !sesion.nombre.trim()
    ) {
      localStorage.removeItem("sesion");
      return null;
    }

    // La sesión debe haber pasado por la verificación MFA.
    if (sesion.mfa !== true) {
      localStorage.removeItem("sesion");
      return null;
    }

    // Comprobar vencimiento si existe una fecha configurada.
    if (
      sesion.expira &&
      Date.now() > Number(sesion.expira)
    ) {
      localStorage.removeItem("sesion");
      return null;
    }

    // Normalizar información.
    sesion.correo = sesion.correo.trim().toLowerCase();
    sesion.nombre = sesion.nombre.trim();

    // Identificación visual del rol.
    // IMPORTANTE: esto NO autoriza operaciones reales.
    sesion.rol =
      sesion.correo === "admin@alerta360.com"
        ? "admin"
        : "cliente";

    return sesion;

  } catch (error) {
    console.error("Error al comprobar la sesión:", error);
    localStorage.removeItem("sesion");
    return null;
  }
}

// ---------- Comprobar si es administrador ----------

function esAdministrador() {
  const sesion = sesionActual();

  return sesion !== null && sesion.rol === "admin";
}

// ---------- Comprobar si es cliente ----------

function esCliente() {
  const sesion = sesionActual();

  return sesion !== null && sesion.rol === "cliente";
}

// ---------- Proteger páginas ----------

function requerirSesion() {
  const sesion = sesionActual();

  if (!sesion) {
    localStorage.removeItem("sesion");
    location.replace("acceso.html");
    return false;
  }

  return true;
}

// ---------- Proteger funciones administrativas ----------

function requerirAdmin() {
  if (!requerirSesion()) return false;

  if (!esAdministrador()) {
    alert("No tienes permisos para acceder a esta sección.");

    location.replace("tienda.html");
    return false;
  }

  return true;
}

// ---------- Cerrar sesión ----------

function cerrarSesion() {
  localStorage.removeItem("sesion");
  location.replace("acceso.html");
}
