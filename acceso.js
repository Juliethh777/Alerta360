// ---------- Utilidades ----------
const obtenerUsuarios = () => JSON.parse(localStorage.getItem("usuarios") || "[]");
const guardarUsuarios = (lista) => localStorage.setItem("usuarios", JSON.stringify(lista));

function mostrarMensaje(id, texto, tipo) {
  const p = document.getElementById(id);
  p.textContent = texto;
  p.className = "mensaje " + (tipo || "");
}

// ---------- Cambiar entre vistas ----------
const vistas = document.querySelectorAll(".vista");
const pestanas = document.querySelectorAll(".pestana");

function mostrarVista(nombre) {
  vistas.forEach(v => { v.hidden = v.dataset.vista !== nombre; });
  pestanas.forEach(p => p.classList.toggle("activa", p.dataset.vista === nombre));
  document.querySelectorAll(".mensaje").forEach(m => { m.textContent = ""; m.className = "mensaje"; });
  reiniciarRecuperar();
}

pestanas.forEach(p => p.addEventListener("click", () => mostrarVista(p.dataset.vista)));

document.querySelectorAll("[data-ir]").forEach(enlace => {
  enlace.addEventListener("click", (e) => {
    e.preventDefault();
    mostrarVista(enlace.dataset.ir);
  });
});

// ---------- Mostrar / ocultar contraseña ----------
document.querySelectorAll(".ver-clave").forEach(boton => {
  boton.addEventListener("click", () => {
    const campo = boton.previousElementSibling;
    const visible = campo.type === "text";
    campo.type = visible ? "password" : "text";
    boton.textContent = visible ? "👁️" : "🙈";
  });
});

// ---------- Registro ----------
document.getElementById("form-registro").addEventListener("submit", (e) => {
  e.preventDefault();

  const nombre = document.getElementById("reg-nombre").value.trim();
  const correo = document.getElementById("reg-correo").value.trim().toLowerCase();
  const clave = document.getElementById("reg-clave").value;
  const clave2 = document.getElementById("reg-clave2").value;

  if (clave !== clave2) {
    return mostrarMensaje("registro-mensaje", "Las contraseñas no coinciden.", "error");
  }

  const usuarios = obtenerUsuarios();
  if (usuarios.some(u => u.correo === correo)) {
    return mostrarMensaje("registro-mensaje", "Ese correo ya está registrado.", "error");
  }

  usuarios.push({ nombre, correo, clave });
  guardarUsuarios(usuarios);

  e.target.reset();
  mostrarMensaje("registro-mensaje", "¡Cuenta creada! Ya puedes iniciar sesión.", "ok");
  setTimeout(() => mostrarVista("login"), 1500);
});

// ---------- Inicio de sesión ----------
document.getElementById("form-login").addEventListener("submit", (e) => {
  e.preventDefault();

  const correo = document.getElementById("login-correo").value.trim().toLowerCase();
  const clave = document.getElementById("login-clave").value;

  const usuario = obtenerUsuarios().find(u => u.correo === correo);

  if (!usuario) {
    return mostrarMensaje("login-mensaje", "No existe una cuenta con ese correo.", "error");
  }
  if (usuario.clave !== clave) {
    return mostrarMensaje("login-mensaje", "Contraseña incorrecta.", "error");
  }

  localStorage.setItem("sesion", JSON.stringify({ nombre: usuario.nombre, correo: usuario.correo }));
  mostrarMensaje("login-mensaje", "Entrando...", "ok");
  setTimeout(() => { window.location.href = "tienda.html"; }, 700);
});

// ---------- Recuperar contraseña (2 pasos) ----------
let correoRecuperar = null;

function reiniciarRecuperar() {
  correoRecuperar = null;
  document.getElementById("form-recuperar").reset();
  document.getElementById("rec-correo").readOnly = false;
  document.getElementById("rec-nueva").hidden = true;
  document.getElementById("rec-clave").required = false;
  document.getElementById("rec-boton").textContent = "Continuar";
}

document.getElementById("form-recuperar").addEventListener("submit", (e) => {
  e.preventDefault();
  const usuarios = obtenerUsuarios();

  // Paso 1: comprobar que el correo existe
  if (!correoRecuperar) {
    const correo = document.getElementById("rec-correo").value.trim().toLowerCase();
    if (!usuarios.some(u => u.correo === correo)) {
      return mostrarMensaje("recuperar-mensaje", "No existe una cuenta con ese correo.", "error");
    }
    correoRecuperar = correo;
    document.getElementById("rec-correo").readOnly = true;
    document.getElementById("rec-nueva").hidden = false;
    document.getElementById("rec-clave").required = true;
    document.getElementById("rec-boton").textContent = "Cambiar contraseña";
    return mostrarMensaje("recuperar-mensaje", "Correo encontrado. Escribe tu nueva contraseña.", "ok");
  }

  // Paso 2: guardar la nueva contraseña
  const nueva = document.getElementById("rec-clave").value;
  if (nueva.length < 6) {
    return mostrarMensaje("recuperar-mensaje", "Mínimo 6 caracteres.", "error");
  }
  const usuario = usuarios.find(u => u.correo === correoRecuperar);
  usuario.clave = nueva;
  guardarUsuarios(usuarios);

  mostrarMensaje("recuperar-mensaje", "Contraseña actualizada. Ya puedes iniciar sesión.", "ok");
  setTimeout(() => mostrarVista("login"), 1500);
});