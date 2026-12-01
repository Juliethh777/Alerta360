
/* =========================================
   ALERTA360 - ACCESO Y AUTENTICACIÓN
   Roles: Administrador y Cliente
========================================= */

// ---------- Configuración ----------

const ADMIN_CORREO = "admin@alerta360.com";
const ADMIN_CLAVE_INICIAL = "admin123";

// ---------- Utilidades ----------

function obtenerUsuarios() {
  try {
    const datos = JSON.parse(localStorage.getItem("usuarios") || "[]");
    return Array.isArray(datos) ? datos : [];
  } catch (error) {
    console.error("Error al leer los usuarios:", error);
    return [];
  }
}

function guardarUsuarios(lista) {
  localStorage.setItem("usuarios", JSON.stringify(lista));
}

function mostrarMensaje(id, texto, tipo = "") {
  const elemento = document.getElementById(id);

  if (!elemento) return;

  elemento.textContent = texto;
  elemento.className = "mensaje " + tipo;
}

// ---------- Administrador predeterminado ----------

(function inicializarAdministrador() {
  const usuarios = obtenerUsuarios();

  const indiceAdmin = usuarios.findIndex(
    usuario => usuario.correo?.trim().toLowerCase() === ADMIN_CORREO
  );

  if (indiceAdmin === -1) {
    usuarios.push({
      nombre: "Administrador",
      correo: ADMIN_CORREO,
      clave: ADMIN_CLAVE_INICIAL,
      rol: "admin"
    });

    guardarUsuarios(usuarios);
  } else {
    // El correo reservado siempre corresponde al administrador.
    usuarios[indiceAdmin].rol = "admin";
    guardarUsuarios(usuarios);
  }
})();

// ---------- Cambiar entre vistas ----------

const vistas = document.querySelectorAll(".vista");
const pestanas = document.querySelectorAll(".pestana");

function mostrarVista(nombre) {
  vistas.forEach(vista => {
    vista.hidden = vista.dataset.vista !== nombre;
  });

  pestanas.forEach(pestana => {
    const activa = pestana.dataset.vista === nombre;

    pestana.classList.toggle("activa", activa);

    pestana.setAttribute("aria-selected", String(activa));
  });

  document.querySelectorAll(".mensaje").forEach(mensaje => {
    mensaje.textContent = "";
    mensaje.className = "mensaje";
  });

  reiniciarRecuperar();
}

pestanas.forEach(pestana => {
  pestana.addEventListener("click", () => {
    mostrarVista(pestana.dataset.vista);
  });
});

document.querySelectorAll("[data-ir]").forEach(enlace => {
  enlace.addEventListener("click", evento => {
    evento.preventDefault();
    mostrarVista(enlace.dataset.ir);
  });
});

// ---------- Mostrar / ocultar contraseña ----------

document.querySelectorAll(".ver-clave").forEach(boton => {
  boton.addEventListener("click", () => {
    const campo = boton.previousElementSibling;

    if (!campo || campo.tagName !== "INPUT") return;

    const visible = campo.type === "text";

    campo.type = visible ? "password" : "text";
    boton.textContent = visible ? "👁️" : "🙈";
    boton.setAttribute(
      "aria-label",
      visible ? "Mostrar contraseña" : "Ocultar contraseña"
    );
  });
});

// ---------- Registro de clientes ----------

document.getElementById("form-registro").addEventListener("submit", evento => {
  evento.preventDefault();

  const nombre = document.getElementById("reg-nombre").value.trim();
  const correo = document.getElementById("reg-correo").value.trim().toLowerCase();
  const clave = document.getElementById("reg-clave").value;
  const clave2 = document.getElementById("reg-clave2").value;

  if (!nombre) {
    return mostrarMensaje(
      "registro-mensaje",
      "Escribe tu nombre completo.",
      "error"
    );
  }

  if (clave.length < 6) {
    return mostrarMensaje(
      "registro-mensaje",
      "La contraseña debe tener mínimo 6 caracteres.",
      "error"
    );
  }

  if (clave !== clave2) {
    return mostrarMensaje(
      "registro-mensaje",
      "Las contraseñas no coinciden.",
      "error"
    );
  }

  const usuarios = obtenerUsuarios();

  if (correo === ADMIN_CORREO || usuarios.some(
    usuario => usuario.correo?.trim().toLowerCase() === correo
  )) {
    return mostrarMensaje(
      "registro-mensaje",
      "Ese correo ya está registrado.",
      "error"
    );
  }

  // Todo registro público se crea como cliente.
  usuarios.push({
    nombre,
    correo,
    clave,
    rol: "cliente"
  });

  guardarUsuarios(usuarios);

  evento.target.reset();

  mostrarMensaje(
    "registro-mensaje",
    "¡Cuenta creada correctamente! Ya puedes iniciar sesión.",
    "ok"
  );

  setTimeout(() => {
    mostrarVista("login");
  }, 1500);
});

// ---------- Inicio de sesión ----------

document.getElementById("form-login").addEventListener("submit", evento => {
  evento.preventDefault();

  const correo = document.getElementById("login-correo").value.trim().toLowerCase();
  const clave = document.getElementById("login-clave").value;

  const usuarios = obtenerUsuarios();

  const usuario = usuarios.find(
    elemento => elemento.correo?.trim().toLowerCase() === correo
  );

  if (!usuario) {
    return mostrarMensaje(
      "login-mensaje",
      "No existe una cuenta con ese correo.",
      "error"
    );
  }

  if (usuario.clave !== clave) {
    return mostrarMensaje(
      "login-mensaje",
      "La contraseña es incorrecta.",
      "error"
    );
  }

  // El rol administrador está reservado para el correo principal.
  const rol = correo === ADMIN_CORREO ? "admin" : "cliente";

  // Mantener actualizado el rol en la lista de usuarios.
  usuario.rol = rol;
  guardarUsuarios(usuarios);

  // Guardar los datos de la sesión.
  const sesion = {
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: rol
  };

  localStorage.setItem("sesion", JSON.stringify(sesion));

  mostrarMensaje(
    "login-mensaje",
    "Inicio de sesión correcto. Entrando...",
    "ok"
  );

  setTimeout(() => {
    window.location.href = "tienda.html";
  }, 700);
});

// ---------- Recuperar contraseña ----------

let correoRecuperar = null;

function reiniciarRecuperar() {
  correoRecuperar = null;

  const formulario = document.getElementById("form-recuperar");
  const campoCorreo = document.getElementById("rec-correo");
  const nuevaClave = document.getElementById("rec-nueva");
  const campoClave = document.getElementById("rec-clave");
  const boton = document.getElementById("rec-boton");

  formulario.reset();

  campoCorreo.readOnly = false;
  nuevaClave.hidden = true;
  campoClave.required = false;
  boton.textContent = "Continuar";
}

document.getElementById("form-recuperar").addEventListener("submit", evento => {
  evento.preventDefault();

  const usuarios = obtenerUsuarios();

  // Paso 1: comprobar el correo.
  if (!correoRecuperar) {
    const correo = document.getElementById("rec-correo").value.trim().toLowerCase();

    const existe = usuarios.some(
      usuario => usuario.correo?.trim().toLowerCase() === correo
    );

    if (!existe) {
      return mostrarMensaje(
        "recuperar-mensaje",
        "No existe una cuenta con ese correo.",
        "error"
      );
    }

    correoRecuperar = correo;

    document.getElementById("rec-correo").readOnly = true;
    document.getElementById("rec-nueva").hidden = false;
    document.getElementById("rec-clave").required = true;
    document.getElementById("rec-boton").textContent = "Cambiar contraseña";

    return mostrarMensaje(
      "recuperar-mensaje",
      "Correo encontrado. Escribe tu nueva contraseña.",
      "ok"
    );
  }

  // Paso 2: actualizar la contraseña.
  const nueva = document.getElementById("rec-clave").value;

  if (nueva.length < 6) {
    return mostrarMensaje(
      "recuperar-mensaje",
      "La contraseña debe tener mínimo 6 caracteres.",
      "error"
    );
  }

  const usuario = usuarios.find(
    elemento => elemento.correo?.trim().toLowerCase() === correoRecuperar
  );

  if (!usuario) {
    return mostrarMensaje(
      "recuperar-mensaje",
      "No se encontró la cuenta.",
      "error"
    );
  }

  usuario.clave = nueva;

  guardarUsuarios(usuarios);

  evento.target.reset();

  mostrarMensaje(
    "recuperar-mensaje",
    "Contraseña actualizada. Ya puedes iniciar sesión.",
    "ok"
  );

  setTimeout(() => {
    mostrarVista("login");
  }, 1500);
});
