
const express = require("express");
const nodemailer = require("nodemailer");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

app.use("/api/", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { mensaje: "Demasiadas solicitudes. Intenta más tarde." }
}));

// ---------- Archivos privados ----------

const DATA_DIR = path.join(__dirname, ".data");
const USERS_FILE = path.join(DATA_DIR, "usuarios.json");
const PENDING_FILE = path.join(DATA_DIR, "pendientes.json");

async function prepararArchivos() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  for (const file of [USERS_FILE, PENDING_FILE]) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, "[]", "utf8");
    }
  }
}

async function leerArchivo(file) {
  try {
    const datos = JSON.parse(await fs.readFile(file, "utf8"));
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

async function guardarArchivo(file, datos) {
  await fs.writeFile(file, JSON.stringify(datos, null, 2), "utf8");
}

// ---------- Correo ----------

let transporter = null;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS.replace(/\s/g, "")
    }
  });
}

// ---------- Utilidades ----------

function generarCodigo() {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashCodigo(codigo) {
  return crypto.createHash("sha256")
    .update(codigo + process.env.OTP_SECRET)
    .digest("hex");
}

function compararCodigo(codigo, hashGuardado) {
  const recibido = Buffer.from(hashCodigo(codigo));
  const guardado = Buffer.from(hashGuardado);

  return recibido.length === guardado.length &&
    crypto.timingSafeEqual(recibido, guardado);
}

async function enviarCodigo(correo, codigo) {
  if (!transporter) {
    throw new Error("El servicio de correo no está configurado.");
  }

  await transporter.sendMail({
    from: `"Alerta360" <${process.env.EMAIL_USER}>`,
    to: correo,
    subject: "Código de verificación - Alerta360",
    text: `Tu código de verificación es ${codigo}. Caduca en 10 minutos.`,
    html: `
      <div style="font-family:Arial;background:#07152c;color:white;padding:30px;border-radius:12px">
        <h2 style="color:#00eaff">ALERTA360</h2>
        <p>Tu código de verificación es:</p>
        <h1 style="letter-spacing:8px;color:#00eaff">${codigo}</h1>
        <p>Este código caduca en 10 minutos.</p>
        <small>Si no solicitaste este código, ignora este mensaje.</small>
      </div>
    `
  });
}

// ---------- Registro ----------

app.post("/api/registro", async (req, res) => {
  try {
    const nombre = String(req.body.nombre || "").trim();
    const correo = String(req.body.correo || "").trim().toLowerCase();
    const clave = String(req.body.clave || "");

    if (!nombre || nombre.length > 100) {
      return res.status(400).json({ mensaje: "Escribe un nombre válido." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 254) {
      return res.status(400).json({ mensaje: "Escribe un correo válido." });
    }

    if (clave.length < 8 || clave.length > 72) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener entre 8 y 72 caracteres."
      });
    }

    if (correo === "admin@alerta360.com") {
      return res.status(400).json({
        mensaje: "No se puede registrar ese correo."
      });
    }

    if (!transporter || !process.env.OTP_SECRET) {
      return res.status(503).json({
        mensaje: "El servicio de verificación no está configurado."
      });
    }

    const usuarios = await leerArchivo(USERS_FILE);
    const pendientes = await leerArchivo(PENDING_FILE);

    if (usuarios.some(u => u.correo === correo)) {
      return res.status(409).json({
        mensaje: "Ese correo ya tiene una cuenta."
      });
    }

    const codigo = generarCodigo();
    const claveHash = await bcrypt.hash(clave, 12);

    const pendiente = {
      nombre,
      correo,
      claveHash,
      codigoHash: hashCodigo(codigo),
      expira: Date.now() + 10 * 60 * 1000,
      intentos: 0
    };

    const restantes = pendientes.filter(p => p.correo !== correo);
    restantes.push(pendiente);

    await guardarArchivo(PENDING_FILE, restantes);
    await enviarCodigo(correo, codigo);

    res.json({
      mensaje: "Te enviamos un código de verificación a tu correo."
    });

  } catch (error) {
    console.error("Error en registro:", error.message);
    res.status(500).json({
      mensaje: "No pudimos completar el registro. Intenta nuevamente."
    });
  }
});

// ---------- Verificar correo ----------

app.post("/api/verificar-correo", async (req, res) => {
  try {
    const correo = String(req.body.correo || "").trim().toLowerCase();
    const codigo = String(req.body.codigo || "").trim();

    if (!/^\d{6}$/.test(codigo)) {
      return res.status(400).json({
        mensaje: "El código debe tener seis dígitos."
      });
    }

    const pendientes = await leerArchivo(PENDING_FILE);
    const usuarios = await leerArchivo(USERS_FILE);

    const indice = pendientes.findIndex(p => p.correo === correo);

    if (indice === -1) {
      return res.status(400).json({
        mensaje: "No hay un registro pendiente para ese correo."
      });
    }

    const pendiente = pendientes[indice];

    if (Date.now() > pendiente.expira) {
      pendientes.splice(indice, 1);
      await guardarArchivo(PENDING_FILE, pendientes);

      return res.status(400).json({
        mensaje: "El código venció. Debes registrarte nuevamente."
      });
    }

    if (pendiente.intentos >= 5) {
      pendientes.splice(indice, 1);
      await guardarArchivo(PENDING_FILE, pendientes);

      return res.status(429).json({
        mensaje: "Superaste los intentos permitidos. Regístrate nuevamente."
      });
    }

    if (!compararCodigo(codigo, pendiente.codigoHash)) {
      pendiente.intentos++;
      await guardarArchivo(PENDING_FILE, pendientes);

      return res.status(400).json({
        mensaje: "El código es incorrecto."
      });
    }

    if (usuarios.some(u => u.correo === correo)) {
      pendientes.splice(indice, 1);
      await guardarArchivo(PENDING_FILE, pendientes);

      return res.status(409).json({
        mensaje: "Ese correo ya tiene una cuenta."
      });
    }

    usuarios.push({
      nombre: pendiente.nombre,
      correo: pendiente.correo,
      claveHash: pendiente.claveHash,
      rol: "cliente",
      verificado: true,
      fechaRegistro: new Date().toISOString()
    });

    pendientes.splice(indice, 1);

    await guardarArchivo(USERS_FILE, usuarios);
    await guardarArchivo(PENDING_FILE, pendientes);

    res.json({
      mensaje: "¡Correo verificado! Tu cuenta fue creada correctamente."
    });

  } catch (error) {
    console.error("Error verificando correo:", error.message);
    res.status(500).json({
      mensaje: "No pudimos verificar el código."
    });
  }
});

// ---------- Inicio de sesión ----------

app.post("/api/login", async (req, res) => {
  try {
    const correo = String(req.body.correo || "").trim().toLowerCase();
    const clave = String(req.body.clave || "");

    const usuarios = await leerArchivo(USERS_FILE);

    const usuario = usuarios.find(u => u.correo === correo);

    if (!usuario) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos."
      });
    }

    if (!usuario.verificado) {
      return res.status(403).json({
        mensaje: "Primero debes verificar tu correo."
      });
    }

    const coincide = await bcrypt.compare(clave, usuario.claveHash);

    if (!coincide) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos."
      });
    }

    res.json({
      mensaje: "Inicio de sesión correcto.",
      usuario: {
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });

  } catch (error) {
    console.error("Error en login:", error.message);
    res.status(500).json({
      mensaje: "No pudimos iniciar sesión."
    });
  }
});

// ---------- Página web ----------

app.use(express.static(__dirname, {
  dotfiles: "ignore",
  index: "acceso.html"
}));

// ---------- Inicio del servidor ----------

prepararArchivos()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Alerta360 funcionando en http://localhost:${PORT}`);
    });
  })
  .catch(error => {
    console.error("No se pudo iniciar el servidor:", error);
    process.exit(1);
  });
