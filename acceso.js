/* =====================================================
   ALERTA360 · acceso.js
   Registro, inicio de sesión, recuperación y MFA (TOTP)
   compatible con Google Authenticator.
   Los datos se guardan en localStorage (modo demostración).
   ===================================================== */

const ADMIN_CORREO = "admin@alerta360.com";
const ADMIN_CLAVE_INICIAL = "admin123";

const CLAVE_USUARIOS = "alerta360_usuarios";
const CLAVE_SESION = "sesion";

const MFA_EMISOR = "Alerta360";
const MFA_DIGITOS = 6;
const MFA_PERIODO = 30;
const MFA_VENTANA = 1;
const MFA_MAX_INTENTOS = 5;

const ALFABETO_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const vistas = document.querySelectorAll(".vista");
const pestanas = document.querySelectorAll(".pestana");

let correoRecuperar = "";
let nuevaClave = false;

let correoMfa = "";
let intentosMfa = 0;

/* ---------- Usuarios ---------- */

function obtenerUsuarios() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_USUARIOS));

    if (!Array.isArray(datos)) return [];

    return datos.filter(usuario =>
      usuario &&
      typeof usuario.correo === "string" &&
      typeof usuario.nombre === "string"
    );
  } catch (error) {
    console.error("Error al leer los usuarios:", error);
    return [];
  }
}

function guardarUsuarios(usuarios) {
  localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
}

function inicializarAdministrador() {
  const usuarios = obtenerUsuarios();
  const indiceAdmin = usuarios.findIndex(
    usuario => usuario.correo === ADMIN_CORREO
  );

  if (indiceAdmin === -1) {
    usuarios.push({
      nombre: "Administrador",
      correo: ADMIN_CORREO,
      clave: ADMIN_CLAVE_INICIAL,
      rol: "admin",
      mfaActivo: false
    });

    guardarUsuarios(usuarios);
    return;
  }

  const admin = usuarios[indiceAdmin];

  admin.rol = "admin";

  // Si la cuenta existe pero no tiene contraseña, se restaura la inicial.
  if (!admin.clave) {
    admin.clave = ADMIN_CLAVE_INICIAL;
  }

  guardarUsuarios(usuarios);
}

/* ---------- Base32 y TOTP (Google Authenticator) ---------- */

function base32Codificar(bytes) {
  let bits = 0;
  let valor = 0;
  let salida = "";

  for (const byte of bytes) {
    valor = (valor << 8) | byte;
    bits += 8;

    while (bits >= 5) {
      salida += ALFABETO_BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    salida += ALFABETO_BASE32[(valor << (5 - bits)) & 31];
  }

  return salida;
}

function base32Decodificar(texto) {
  const limpio = String(texto)
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, "");

  let bits = 0;
  let valor = 0;

  const bytes = [];

  for (const caracter of limpio) {
    const indice = ALFABETO_BASE32.indexOf(caracter);

    if (indice === -1) continue;

    valor = (valor << 5) | indice;
    bits += 5;

    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

function generarSecretoMfa() {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return base32Codificar(bytes);
}

async function generarCodigoMfa(secreto, ventana = 0, tiempo = Date.now()) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error(
      "La verificación MFA requiere abrir la app desde localhost o HTTPS."
    );
  }

  const clave = base32Decodificar(secreto);

  const llave = await crypto.subtle.importKey(
    "raw",
    clave,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  const contador = Math.floor(tiempo / 1000 / MFA_PERIODO) + ventana;

  const buffer = new ArrayBuffer(8);
  const vista = new DataView(buffer);

  vista.setUint32(0, Math.floor(contador / 4294967296), false);
  vista.setUint32(4, contador >>> 0, false);

  const firma = new Uint8Array(
    await crypto.subtle.sign("HMAC", llave, buffer)
  );

  const offset = firma[firma.length - 1] & 0x0f;

  const binario =
    ((firma[offset] & 0x7f) << 24) |
    ((firma[offset + 1] & 0xff) << 16) |
    ((firma[offset + 2] & 0xff) << 8) |
    (firma[offset + 3] & 0xff);

  return String(binario % 10 ** MFA_DIGITOS).padStart(MFA_DIGITOS, "0");
}

async function verificarCodigoMfa(secreto, codigo) {
  for (let ventana = -MFA_VENTANA; ventana <= MFA_VENTANA; ventana++) {
    if (await generarCodigoMfa(secreto, ventana) === codigo) {
      return true;
    }
  }

  return false;
}

function generarUriMfa(usuario) {
  // Formato estándar: Emisor:cuenta (el ":" separa, no se codifica).
  const etiqueta = [
    encodeURIComponent(MFA_EMISOR),
    encodeURIComponent(usuario.correo)
  ].join(":");

  return [
    `otpauth://totp/${etiqueta}`,
    `?secret=${usuario.mfaSecret}`,
    `&issuer=${encodeURIComponent(MFA_EMISOR)}`,
    "&algorithm=SHA1",
    `&digits=${MFA_DIGITOS}`,
    `&period=${MFA_PERIODO}`
  ].join("");
}

function dibujarQrMfa(usuario) {
  const contenedor = document.getElementById("mfa-qr");
  const secreto = document.getElementById("mfa-secreto");
  const enlaceApp = document.getElementById("mfa-abrir-app");

  if (!contenedor) return;

  const uri = generarUriMfa(usuario);

  contenedor.innerHTML = "";

  if (secreto) {
    secreto.textContent = usuario.mfaSecret;
  }

  if (enlaceApp) {
    enlaceApp.href = uri;
  }

  if (typeof QRCode !== "function") {
    contenedor.textContent =
      "No se pudo generar el QR. Usa la clave manual.";
    return;
  }

  // Un QR más grande hace que el teléfono lo lea sin problemas.
  new QRCode(contenedor, {
    text: uri,
    width: 260,
    height: 260,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M
  });
}

/* ---------- Sesión ---------- */

function iniciarSesion(usuario) {
  const sesion = {
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.correo === ADMIN_CORREO ? "admin" : "cliente",
    mfa: true
  };

  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));

  window.location.href = "tienda.html";
}

/* ---------- Interfaz ---------- */

function mostrarVista(nombre) {
  vistas.forEach(vista => {
    vista.hidden = vista.dataset.vista !== nombre;
  });

  pestanas.forEach(pestana => {
    pestana.classList.toggle(
      "activa",
      pestana.dataset.vista === nombre
    );
  });

  if (nombre === "recuperar") {
    reiniciarRecuperar();
  }

  if (nombre === "login") {
    reiniciarMfa();
  }

  // Evita que el QR quede recortado al cambiar de vista.
  window.scrollTo(0, 0);
}

function mostrarMensaje(id, mensaje, error = false) {
  const elemento = document.getElementById(id);

  if (!elemento) return;

  elemento.textContent = mensaje;
  elemento.style.color = error ? "#e05252" : "#299b65";
}

function reiniciarMfa() {
  correoMfa = "";
  intentosMfa = 0;

  const configurar = document.getElementById("form-mfa-configurar");
  const verificar = document.getElementById("form-mfa-verificar");
  const qr = document.getElementById("mfa-qr");
  const secreto = document.getElementById("mfa-secreto");
  const correo = document.getElementById("mfa-correo");

  if (configurar) configurar.reset();
  if (verificar) verificar.reset();
  if (qr) qr.innerHTML = "";
  if (secreto) secreto.textContent = "";
  if (correo) correo.textContent = "";

  mostrarMensaje("mfa-config-mensaje", "");
  mostrarMensaje("mfa-verificar-mensaje", "");
}

function reiniciarRecuperar() {
  correoRecuperar = "";
  nuevaClave = false;

  const formulario = document.getElementById("form-recuperar");
  const campoCorreo = document.getElementById("rec-correo");
  const campoClave = document.getElementById("rec-clave");
  const nueva = document.getElementById("rec-nueva");
  const boton = document.getElementById("rec-boton");

  if (formulario) formulario.reset();
  if (campoCorreo) campoCorreo.readOnly = false;
  if (campoClave) campoClave.value = "";
  if (nueva) nueva.hidden = true;
  if (boton) boton.textContent = "Continuar →";

  mostrarMensaje("recuperar-mensaje", "");
}

/* ---------- Utilidades ---------- */

function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function codigoValido(codigo) {
  return /^\d{6}$/.test(codigo);
}

/* ---------- Navegación ---------- */

pestanas.forEach(pestana => {
  pestana.addEventListener("click", () => {
    mostrarVista(pestana.dataset.vista);
  });
});

document.querySelectorAll("[data-ir]").forEach(elemento => {
  elemento.addEventListener("click", evento => {
    evento.preventDefault();
    mostrarVista(elemento.dataset.ir);
  });
});

/* ---------- Mostrar u ocultar contraseñas ---------- */

document.querySelectorAll(".ver-clave").forEach(boton => {
  boton.addEventListener("click", () => {
    const contenedor = boton.closest(".campo-clave");

    if (!contenedor) return;

    const campo = contenedor.querySelector("input");

    if (!campo) return;

    campo.type = campo.type === "password" ? "text" : "password";
  });
});

/* ---------- Copiar clave manual del MFA ---------- */

const botonCopiarMfa = document.getElementById("mfa-copiar");

botonCopiarMfa?.addEventListener("click", async () => {
  const secreto = document.getElementById("mfa-secreto")?.textContent.trim();

  if (!secreto) return;

  try {
    await navigator.clipboard.writeText(secreto);
    mostrarMensaje("mfa-config-mensaje", "Clave copiada al portapapeles.");
  } catch (error) {
    // Alternativa para navegadores sin permiso de portapapeles.
    const area = document.createElement("textarea");
    area.value = secreto;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();

    try {
      document.execCommand("copy");
      mostrarMensaje("mfa-config-mensaje", "Clave copiada al portapapeles.");
    } catch (fallo) {
      mostrarMensaje(
        "mfa-config-mensaje",
        "Selecciona la clave manual y cópiala.",
        true
      );
    }

    document.body.removeChild(area);
  }
});

/* ---------- Registro ---------- */

const formularioRegistro = document.getElementById("form-registro");

formularioRegistro?.addEventListener("submit", evento => {
  evento.preventDefault();

  const nombre = document.getElementById("reg-nombre").value.trim();
  const correo = document.getElementById("reg-correo").value.trim().toLowerCase();
  const clave = document.getElementById("reg-clave").value;
  const clave2 = document.getElementById("reg-clave2").value;

  if (!nombre || nombre.length > 100) {
    mostrarMensaje("registro-mensaje", "Escribe un nombre válido.", true);
    return;
  }

  if (!correoValido(correo) || correo.length > 254) {
    mostrarMensaje("registro-mensaje", "Escribe un correo válido.", true);
    return;
  }

  if (clave.length < 8 || clave.length > 72) {
    mostrarMensaje(
      "registro-mensaje",
      "La contraseña debe tener entre 8 y 72 caracteres.",
      true
    );
    return;
  }

  if (clave !== clave2) {
    mostrarMensaje("registro-mensaje", "Las contraseñas no coinciden.", true);
    return;
  }

  const usuarios = obtenerUsuarios();

  if (usuarios.some(usuario => usuario.correo === correo)) {
    mostrarMensaje("registro-mensaje", "Ese correo ya tiene una cuenta.", true);
    return;
  }

  usuarios.push({
    nombre,
    correo,
    clave,
    rol: "cliente",
    mfaActivo: false
  });

  guardarUsuarios(usuarios);

  formularioRegistro.reset();

  const campoLogin = document.getElementById("login-correo");
  if (campoLogin) campoLogin.value = correo;

  mostrarMensaje(
    "registro-mensaje",
    "¡Cuenta creada! Ya puedes iniciar sesión."
  );

  setTimeout(() => {
    mostrarVista("login");
    mostrarMensaje(
      "login-mensaje",
      "Tu cuenta fue creada. Inicia sesión para configurar Google Authenticator."
    );
  }, 1200);
});

/* ---------- Inicio de sesión ---------- */

const formularioLogin = document.getElementById("form-login");

formularioLogin?.addEventListener("submit", evento => {
  evento.preventDefault();

  const correo = document.getElementById("login-correo").value.trim().toLowerCase();
  const clave = document.getElementById("login-clave").value;

  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find(u => u.correo === correo);

  if (!usuario || usuario.clave !== clave) {
    mostrarMensaje(
      "login-mensaje",
      "Correo o contraseña incorrectos.",
      true
    );
    return;
  }

  // Primera vez: se debe configurar Google Authenticator.
  if (!usuario.mfaActivo || !usuario.mfaSecret) {
    if (!usuario.mfaSecret) {
      usuario.mfaSecret = generarSecretoMfa();
      usuario.mfaActivo = false;
      guardarUsuarios(usuarios);
    }

    correoMfa = usuario.correo;
    intentosMfa = 0;

    dibujarQrMfa(usuario);

    mostrarMensaje("mfa-config-mensaje", "");
    mostrarVista("mfa-configurar");

    // No se enfoca el campo aquí: en el celular el teclado taparía el QR.
    // Se lleva el QR arriba para que siempre quede visible y escaneable.
    requestAnimationFrame(() => {
      document
        .getElementById("mfa-qr")
        ?.scrollIntoView({ block: "start" });
    });

    return;
  }

  // Ya tiene MFA: se solicita el código de 6 dígitos.
  correoMfa = usuario.correo;
  intentosMfa = 0;

  const correoElemento = document.getElementById("mfa-correo");
  if (correoElemento) correoElemento.textContent = usuario.correo;

  const formularioMfa = document.getElementById("form-mfa-verificar");
  if (formularioMfa) formularioMfa.reset();

  mostrarMensaje("mfa-verificar-mensaje", "");
  mostrarVista("mfa-verificar");

  document
    .getElementById("mfa-verificar-codigo")
    ?.focus({ preventScroll: true });

  window.scrollTo(0, 0);
});

/* ---------- MFA: activación ---------- */

const formularioMfaConfigurar = document.getElementById(
  "form-mfa-configurar"
);

formularioMfaConfigurar?.addEventListener("submit", async evento => {
  evento.preventDefault();

  const codigo = document
    .getElementById("mfa-config-codigo")
    .value
    .trim();

  if (!codigoValido(codigo)) {
    mostrarMensaje(
      "mfa-config-mensaje",
      "Escribe el código de 6 números.",
      true
    );
    return;
  }

  const usuarios = obtenerUsuarios();
  const indice = usuarios.findIndex(
    usuario => usuario.correo === correoMfa
  );

  if (indice === -1) {
    mostrarMensaje(
      "mfa-config-mensaje",
      "No se encontró la cuenta. Inicia sesión de nuevo.",
      true
    );
    mostrarVista("login");
    return;
  }

  const usuario = usuarios[indice];
  const boton = formularioMfaConfigurar.querySelector('button[type="submit"]');

  if (boton) boton.disabled = true;

  try {
    const valido = await verificarCodigoMfa(usuario.mfaSecret, codigo);

    if (!valido) {
      intentosMfa++;

      if (intentosMfa >= MFA_MAX_INTENTOS) {
        mostrarVista("login");
        mostrarMensaje(
          "login-mensaje",
          "Demasiados intentos. Inicia sesión nuevamente.",
          true
        );
        return;
      }

      mostrarMensaje(
        "mfa-config-mensaje",
        `Código incorrecto. Intentos restantes: ${MFA_MAX_INTENTOS - intentosMfa}.`,
        true
      );
      return;
    }

    usuario.mfaActivo = true;
    usuario.mfaActivadoEn = new Date().toISOString();

    guardarUsuarios(usuarios);

    mostrarMensaje(
      "mfa-config-mensaje",
      "MFA activado correctamente. Entrando..."
    );

    iniciarSesion(usuario);
  } catch (error) {
    mostrarMensaje("mfa-config-mensaje", error.message, true);
  } finally {
    if (boton) boton.disabled = false;
  }
});

/* ---------- MFA: verificación ---------- */

const formularioMfaVerificar = document.getElementById(
  "form-mfa-verificar"
);

formularioMfaVerificar?.addEventListener("submit", async evento => {
  evento.preventDefault();

  const codigo = document
    .getElementById("mfa-verificar-codigo")
    .value
    .trim();

  if (!codigoValido(codigo)) {
    mostrarMensaje(
      "mfa-verificar-mensaje",
      "Escribe el código de 6 números.",
      true
    );
    return;
  }

  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find(u => u.correo === correoMfa);

  if (!usuario || !usuario.mfaSecret) {
    mostrarMensaje(
      "mfa-verificar-mensaje",
      "La cuenta no tiene MFA configurado. Inicia sesión de nuevo.",
      true
    );
    mostrarVista("login");
    return;
  }

  const boton = formularioMfaVerificar.querySelector('button[type="submit"]');

  if (boton) boton.disabled = true;

  try {
    const valido = await verificarCodigoMfa(usuario.mfaSecret, codigo);

    if (!valido) {
      intentosMfa++;

      if (intentosMfa >= MFA_MAX_INTENTOS) {
        mostrarVista("login");
        mostrarMensaje(
          "login-mensaje",
          "Demasiados intentos. Inicia sesión nuevamente.",
          true
        );
        return;
      }

      mostrarMensaje(
        "mfa-verificar-mensaje",
        `Código incorrecto. Intentos restantes: ${MFA_MAX_INTENTOS - intentosMfa}.`,
        true
      );
      return;
    }

    iniciarSesion(usuario);
  } catch (error) {
    mostrarMensaje("mfa-verificar-mensaje", error.message, true);
  } finally {
    if (boton) boton.disabled = false;
  }
});

/* ---------- Recuperación de contraseña ---------- */

const formularioRecuperar = document.getElementById("form-recuperar");

formularioRecuperar?.addEventListener("submit", evento => {
  evento.preventDefault();

  const campoCorreo = document.getElementById("rec-correo");
  const campoClave = document.getElementById("rec-clave");
  const nueva = document.getElementById("rec-nueva");
  const boton = document.getElementById("rec-boton");

  if (!nuevaClave) {
    const correo = campoCorreo.value.trim().toLowerCase();

    if (!correoValido(correo)) {
      mostrarMensaje("recuperar-mensaje", "Escribe un correo válido.", true);
      return;
    }

    const usuarios = obtenerUsuarios();
    const existe = usuarios.some(usuario => usuario.correo === correo);

    if (!existe) {
      mostrarMensaje(
        "recuperar-mensaje",
        "No existe una cuenta con ese correo.",
        true
      );
      return;
    }

    correoRecuperar = correo;
    nuevaClave = true;

    campoCorreo.readOnly = true;

    if (nueva) nueva.hidden = false;
    if (boton) boton.textContent = "Guardar nueva contraseña →";

    mostrarMensaje(
      "recuperar-mensaje",
      "Escribe tu nueva contraseña."
    );

    campoClave?.focus();
    return;
  }

  const clave = campoClave.value;

  if (clave.length < 8 || clave.length > 72) {
    mostrarMensaje(
      "recuperar-mensaje",
      "La contraseña debe tener entre 8 y 72 caracteres.",
      true
    );
    return;
  }

  const usuarios = obtenerUsuarios();
  const indice = usuarios.findIndex(
    usuario => usuario.correo === correoRecuperar
  );

  if (indice === -1) {
    mostrarMensaje(
      "recuperar-mensaje",
      "No se encontró la cuenta. Intenta de nuevo.",
      true
    );
    reiniciarRecuperar();
    return;
  }

  usuarios[indice].clave = clave;
  guardarUsuarios(usuarios);

  mostrarMensaje(
    "recuperar-mensaje",
    "Contraseña actualizada. Ya puedes iniciar sesión."
  );

  if (campoCorreo) campoCorreo.readOnly = false;
  if (nueva) nueva.hidden = true;
  if (boton) boton.textContent = "Continuar →";

  correoRecuperar = "";
  nuevaClave = false;

  setTimeout(() => {
    mostrarVista("login");
    mostrarMensaje(
      "login-mensaje",
      "Contraseña actualizada. Inicia sesión con tu nueva contraseña."
    );
  }, 1600);
});

/* ---------- Inicio ---------- */

inicializarAdministrador();
mostrarVista("login");
