
const API = "/api";

const vistas = document.querySelectorAll(".vista");
const pestanas = document.querySelectorAll(".pestana");

let correoPendiente = "";

function mostrarVista(nombre) {
    vistas.forEach(vista => {
        vista.hidden = vista.dataset.vista !== nombre;
    });

    pestanas.forEach(pestana => {
        pestana.classList.toggle(
            "activa",
            pestana.dataset.ir === nombre
        );
    });
}

function mostrarMensaje(id, mensaje, error = false) {
    const elemento = document.getElementById(id);

    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.style.color = error ? "#e05252" : "#299b65";
}

async function enviarSolicitud(ruta, datos) {
    const respuesta = await fetch(`${API}/${ruta}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "Ocurrió un error.");
    }

    return resultado;
}

// Navegación entre formularios
document.querySelectorAll("[data-ir]").forEach(elemento => {
    elemento.addEventListener("click", evento => {
        evento.preventDefault();

        const destino = elemento.dataset.ir;

        if (destino === "verificar" && !correoPendiente) {
            return;
        }

        mostrarVista(destino);
    });
});

// Mostrar u ocultar contraseñas
document.querySelectorAll(".ver-clave").forEach(boton => {
    boton.addEventListener("click", () => {
        const contenedor = boton.closest(".campo-clave");

        if (!contenedor) return;

        const campo = contenedor.querySelector("input");

        if (!campo) return;

        campo.type = campo.type === "password" ? "text" : "password";
    });
});

// REGISTRO
const formularioRegistro = document.getElementById("form-registro");

formularioRegistro?.addEventListener("submit", async evento => {
    evento.preventDefault();

    const nombre = document.getElementById("reg-nombre").value.trim();
    const correo = document.getElementById("reg-correo").value.trim().toLowerCase();
    const clave = document.getElementById("reg-clave").value;
    const confirmar = document.getElementById("reg-clave2").value;

    if (clave !== confirmar) {
        mostrarMensaje("registro-mensaje", "Las contraseñas no coinciden.", true);
        return;
    }

    if (clave.length < 8) {
        mostrarMensaje("registro-mensaje", "La contraseña debe tener mínimo 8 caracteres.", true);
        return;
    }

    const boton = formularioRegistro.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true;

    mostrarMensaje("registro-mensaje", "Enviando código de verificación...");

    try {
        const resultado = await enviarSolicitud("registro", {
            nombre,
            correo,
            clave
        });

        correoPendiente = correo;

        const campoCorreo = document.getElementById("verif-correo");
        if (campoCorreo) campoCorreo.value = correo;

        mostrarMensaje("verificar-mensaje", "");
        formularioRegistro.reset();

        mostrarVista("verificar");

        mostrarMensaje(
            "verificar-mensaje",
            resultado.mensaje || "Revisa tu correo para encontrar el código."
        );
    } catch (error) {
        mostrarMensaje("registro-mensaje", error.message, true);
    } finally {
        if (boton) boton.disabled = false;
    }
});

// VERIFICACIÓN DEL CORREO
const formularioVerificar = document.getElementById("form-verificar");

formularioVerificar?.addEventListener("submit", async evento => {
    evento.preventDefault();

    const codigo = document.getElementById("verif-codigo").value.trim();

    if (!correoPendiente) {
        mostrarMensaje("verificar-mensaje", "Primero debes registrarte.", true);
        mostrarVista("registro");
        return;
    }

    if (!/^\d{6}$/.test(codigo)) {
        mostrarMensaje("verificar-mensaje", "Ingresa el código de 6 números.", true);
        return;
    }

    const boton = formularioVerificar.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true;

    try {
        const resultado = await enviarSolicitud("verificar-correo", {
            correo: correoPendiente,
            codigo
        });

        mostrarMensaje(
            "verificar-mensaje",
            resultado.mensaje || "¡Correo verificado correctamente!"
        );

        formularioVerificar.reset();
        correoPendiente = "";

        setTimeout(() => {
            mostrarVista("login");
        }, 1800);

    } catch (error) {
        mostrarMensaje("verificar-mensaje", error.message, true);
    } finally {
        if (boton) boton.disabled = false;
    }
});

// INICIO DE SESIÓN
const formularioLogin = document.getElementById("form-login");

formularioLogin?.addEventListener("submit", async evento => {
    evento.preventDefault();

    const correo = document.getElementById("login-correo").value.trim().toLowerCase();
    const clave = document.getElementById("login-clave").value;

    const boton = formularioLogin.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true;

    try {
        const resultado = await enviarSolicitud("login", {
            correo,
            clave
        });

        // Se conserva esta información para que la tienda actual
        // pueda reconocer al usuario durante la demostración.
        localStorage.setItem("sesion", JSON.stringify(resultado.usuario));

        window.location.href = "tienda.html";

    } catch (error) {
        mostrarMensaje("login-mensaje", error.message, true);
    } finally {
        if (boton) boton.disabled = false;
    }
});

// RECUPERACIÓN DE CONTRASEÑA
// No se permite cambiarla sin verificar la identidad por correo.
const formularioRecuperar = document.getElementById("form-recuperar");

formularioRecuperar?.addEventListener("submit", evento => {
    evento.preventDefault();

    mostrarMensaje(
        "recuperar-mensaje",
        "La recuperación segura por correo todavía no está habilitada. Contacta al administrador.",
        true
    );
});

// Vista inicial
mostrarVista("login");

