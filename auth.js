
/* =========================================
   ALERTA360 - CONTROL DE SESIONES
   Roles: Administrador y Cliente
========================================= */

// ---------- Obtener sesión actual ----------

function sesionActual() {
  try {
    const sesion = JSON.parse(localStorage.getItem("sesion"));

    if (
      !sesion ||
      typeof sesion !== "object" ||
      !sesion.correo ||
      !sesion.nombre
    ) {
      return null;
    }

    // Normalizar el correo.
    sesion.correo = sesion.correo.trim().toLowerCase();

    // El administrador se identifica por su correo reservado.
    sesion.rol =
      sesion.correo === "admin@alerta360.com"
        ? "admin"
        : "cliente";

    return sesion;

  } catch (error) {
    console.error("Error al comprobar la sesión:", error);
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
