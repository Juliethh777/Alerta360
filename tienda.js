
/* =====================================================
   ALERTA360 · tienda.js
   Catálogo + carrito + admin + asesor + menú + usuario
   ===================================================== */

/* ---------- Datos ---------- */
const productosBase = [
  {
    id: 1,
    nombre: "Cámara Wi-Fi interior 2K",
    categoria: "Cámaras",
    icono: "📷",
    precio: 129000,
    precioAnterior: 159000
  },
  {
    id: 2,
    nombre: "Cámara exterior resistente al agua IP66",
    categoria: "Cámaras",
    icono: "📹",
    precio: 219000
  },
  {
    id: 3,
    nombre: "Alarma inalámbrica con sirena 110 dB",
    categoria: "Alarmas",
    icono: "🚨",
    precio: 179000
  },
  {
    id: 4,
    nombre: "Kit de alarma para puertas y ventanas",
    categoria: "Alarmas",
    icono: "🔔",
    precio: 249000,
    precioAnterior: 289000
  },
  {
    id: 5,
    nombre: "Sensor de movimiento PIR",
    categoria: "Sensores",
    icono: "📡",
    precio: 59000
  },
  {
    id: 6,
    nombre: "Sensor de humo inteligente",
    categoria: "Sensores",
    icono: "🔥",
    precio: 89000
  }
];

const CLAVE_PRODUCTOS = "alerta360_productos";
const CLAVE_CARRITO = "alerta360_carrito";

/* ---------- Roles ---------- */
function usuarioEsAdmin() {
  return typeof esAdministrador === "function" && esAdministrador();
}

/* ---------- Productos ---------- */
function cargarProductos() {
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE_PRODUCTOS));

    if (
      Array.isArray(guardados) &&
      guardados.every(p =>
        p &&
        typeof p.id === "number" &&
        typeof p.nombre === "string" &&
        typeof p.categoria === "string" &&
        typeof p.precio === "number"
      )
    ) {
      return guardados;
    }
  } catch (error) {
    console.error("Error al cargar productos:", error);
  }

  return productosBase.map(p => ({ ...p }));
}

let productos = cargarProductos();

const iconosCategoria = {
  "Cámaras": "📷",
  "Alarmas": "🚨",
  "Sensores": "📡"
};

let categoriaActiva = null;
let textoBusqueda = "";

/* ---------- Elementos ---------- */
const contenedor = document.getElementById("lista-productos");
const contCategorias = document.getElementById("categorias");
const buscador = document.getElementById("buscador");
const sinResultados = document.getElementById("sin-resultados");
const contador = document.getElementById("contador-carrito");

/* ---------- Utilidades ---------- */
const formatearPrecio = valor =>
  "$" + Number(valor).toLocaleString("es-CO");

function esc(texto) {
  return String(texto).replace(/[&<>"']/g, caracter => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[caracter]));
}

/* ---------- Carrito ---------- */
function leerCarrito() {
  try {
    const carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO));

    if (Array.isArray(carrito)) {
      return carrito.filter(item =>
        item &&
        Number.isFinite(Number(item.id)) &&
        Number.isFinite(Number(item.cantidad)) &&
        Number(item.cantidad) > 0
      );
    }
  } catch (error) {
    console.error("Error al leer el carrito:", error);
  }

  return [];
}

function guardarCarrito(carrito) {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  } catch (error) {
    console.error("Error al guardar el carrito:", error);
  }
}

function actualizarContador() {
  renderizarCarrito();
}

function agregarAlCarrito(id) {
  const producto = productos.find(p => p.id === id);

  if (!producto) return;

  const carrito = leerCarrito();
  const item = carrito.find(p => p.id === id);

  if (item) {
    item.cantidad++;
  } else {
    carrito.push({ id, cantidad: 1 });
  }

  guardarCarrito(carrito);
  actualizarContador();
}

/* ---------- Catálogo: categorías ---------- */
function renderizarCategorias() {
  const categorias = [
    ...new Set(productos.map(p => p.categoria))
  ];

  contCategorias.innerHTML = categorias.map(categoria => `
    <button
      type="button"
      class="cat-tile ${categoria === categoriaActiva ? "activo" : ""}"
      data-cat="${esc(categoria)}"
    >
      <span>
        <strong>${esc(categoria)}</strong>
        <small>
          ${categoria === categoriaActiva ? "Ver todos ✕" : "Filtrar →"}
        </small>
      </span>

      <em>${iconosCategoria[categoria] || "📦"}</em>
    </button>
  `).join("");
}

function tarjetaProducto(producto) {
  const imagenes = {
    1: "https://images.unsplash.com/photo-1558002038-1055907df827?w=700",
    2: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=700",
    3: "https://images.unsplash.com/photo-1558008258-3256797b43f3?w=700",
    4: "https://images.unsplash.com/photo-1558008258-3256797b43f3?w=700",
    5: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=700",
    6: "https://images.unsplash.com/photo-1581093458791-9d42e3c9f6c3?w=700"
  };

  const imagen = producto.imagen || imagenes[producto.id];

  return `
    <article class="prod">

      ${producto.precioAnterior
        ? '<span class="badge">OFERTA</span>'
        : ""
      }

      <div class="prod-img">
        <span class="producto-icono" ${imagen ? "hidden" : ""}>
          ${esc(producto.icono || "📦")}
        </span>

        ${imagen
          ? `<img
               src="${esc(imagen)}"
               alt="${esc(producto.nombre)}"
               loading="lazy"
               onerror="this.style.display='none';this.previousElementSibling.hidden=false"
             >`
          : ""
        }
      </div>

      <h3>${esc(producto.nombre)}</h3>

      <div class="prod-pie">
        <div class="prod-precios">
          ${producto.precioAnterior
            ? `<s>${formatearPrecio(producto.precioAnterior)}</s>`
            : ""
          }
          <b>${formatearPrecio(producto.precio)}</b>
        </div>

        <button
          type="button"
          class="btn-cart"
          data-id="${producto.id}"
          aria-label="Agregar al carrito"
        >
          🛒
        </button>
      </div>
    </article>
  `;
}

/* ---------- Catálogo: productos ---------- */
function renderizarProductos() {
  const texto = textoBusqueda.trim().toLowerCase();

  const visibles = productos.filter(producto =>
    (!categoriaActiva || producto.categoria === categoriaActiva) &&
    producto.nombre.toLowerCase().includes(texto)
  );

  const categorias = [
    ...new Set(visibles.map(p => p.categoria))
  ];

  contenedor.innerHTML = categorias.map(categoria => `
    <div class="grupo">

      <h3 class="grupo-titulo">
        ${iconosCategoria[categoria] || "📦"}
        ${esc(categoria)}
      </h3>

      <div class="rejilla">
        ${visibles
          .filter(p => p.categoria === categoria)
          .map(tarjetaProducto)
          .join("")
        }
      </div>

    </div>
  `).join("");

  sinResultados.hidden = visibles.length > 0;
}

/* ---------- Eventos del catálogo ---------- */
contCategorias.addEventListener("click", evento => {
  const boton = evento.target.closest("[data-cat]");

  if (!boton) return;

  categoriaActiva =
    categoriaActiva === boton.dataset.cat
      ? null
      : boton.dataset.cat;

  renderizarCategorias();
  renderizarProductos();
});

buscador.addEventListener("input", () => {
  textoBusqueda = buscador.value;
  renderizarProductos();
});

contenedor.addEventListener("click", evento => {
  const boton = evento.target.closest("[data-id]");

  if (!boton) return;

  agregarAlCarrito(Number(boton.dataset.id));

  boton.textContent = "✓";

  setTimeout(() => {
    boton.textContent = "🛒";
  }, 800);
});

/* =====================================================
   USUARIO Y CIERRE DE SESIÓN
   ===================================================== */
(function () {
  const sesion = sesionActual();

  if (sesion) {
    document.getElementById("usuario-nombre").textContent =
      "👤 " + sesion.nombre +
      (usuarioEsAdmin() ? " (admin)" : " (cliente)");
  }

  document
    .getElementById("btn-salir")
    .addEventListener("click", cerrarSesion);
})();

/* =====================================================
   PANEL DE ADMINISTRADOR
   ===================================================== */
(function () {

  // Si no es administrador, no se habilita ninguna función.
  if (!usuarioEsAdmin()) {
    document.getElementById("nav-admin").hidden = true;
    return;
  }

  // Mostrar acceso al panel.
  document.getElementById("nav-admin").hidden = false;

  const form = document.getElementById("form-producto");
  const lista = document.getElementById("admin-lista");
  const botonRestaurar = document.getElementById("btn-restaurar");

  /* Guardar catálogo */
  function guardar() {
    if (!usuarioEsAdmin()) return;

    try {
      localStorage.setItem(
        CLAVE_PRODUCTOS,
        JSON.stringify(productos)
      );
    } catch (error) {
      console.error("Error al guardar productos:", error);
      alert("No se pudieron guardar los productos.");
    }
  }

  /* Mostrar productos en administración */
  function pintarLista() {
    if (!usuarioEsAdmin()) return;

    lista.innerHTML = productos.map(producto => `
      <div class="fila-admin">

        <span>
          ${esc(producto.icono || "📦")}
          ${esc(producto.nombre)}
          · ${esc(producto.categoria)}
          · ${formatearPrecio(producto.precio)}
        </span>

        <button
          type="button"
          data-del="${producto.id}"
        >
          Eliminar
        </button>

      </div>
    `).join("") || "<p>No hay productos.</p>";
  }

  /* Actualizar catálogo y panel */
  function refrescar() {
    if (!usuarioEsAdmin()) return;

    categoriaActiva = null;

    renderizarCategorias();
    renderizarProductos();
    pintarLista();
    actualizarContador();
  }

  /* Agregar producto */
  form.addEventListener("submit", evento => {
    evento.preventDefault();

    if (!usuarioEsAdmin()) {
      alert("No tienes permisos para realizar esta acción.");
      return;
    }

    const datos = new FormData(form);

    const nombre = String(datos.get("nombre") || "").trim();
    const categoria = String(datos.get("categoria") || "").trim();
    const icono = String(datos.get("icono") || "").trim();
    const precio = Number(datos.get("precio"));

    if (!nombre || !categoria || !Number.isFinite(precio) || precio < 1000) {
      alert("Verifica los datos del producto.");
      return;
    }

    productos.push({
      id: Date.now(),
      nombre,
      categoria,
      icono: icono || "📦",
      precio
    });

    guardar();
    form.reset();
    refrescar();

    alert("Producto agregado correctamente.");
  });

  /* Eliminar producto */
  lista.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-del]");

    if (!boton) return;

    if (!usuarioEsAdmin()) {
      alert("No tienes permisos para realizar esta acción.");
      return;
    }

    const id = Number(boton.dataset.del);

    const producto = productos.find(p => p.id === id);

    if (!producto) return;

    const confirmar = confirm(
      `¿Deseas eliminar "${producto.nombre}" del catálogo?`
    );

    if (!confirmar) return;

    productos = productos.filter(p => p.id !== id);

    guardar();
    refrescar();
  });

  /* Restaurar catálogo */
  botonRestaurar.addEventListener("click", () => {

    if (!usuarioEsAdmin()) {
      alert("No tienes permisos para realizar esta acción.");
      return;
    }

    const confirmar = confirm(
      "¿Estás seguro de restaurar el catálogo original? Se perderán los productos agregados."
    );

    if (!confirmar) return;

    localStorage.removeItem(CLAVE_PRODUCTOS);

    productos = productosBase.map(p => ({ ...p }));

    refrescar();

    alert("Catálogo original restaurado.");
  });

  pintarLista();

})();

/* =====================================================
   ASESOR VIRTUAL
   ===================================================== */
(function () {

  const log = document.getElementById("chat-log");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const chips = document.querySelector(".chat-chips");
  const burbujaBtn = document.getElementById("chat-burbuja");
  const panel = document.getElementById("chat-panel");

  const norm = texto =>
    texto.toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  function abrir() {
    panel.hidden = false;
    burbujaBtn.classList.add("abierto");
    input.focus();
  }

  function cerrar() {
    panel.hidden = true;
    burbujaBtn.classList.remove("abierto");
  }

  burbujaBtn.addEventListener("click", () => {
    panel.hidden ? abrir() : cerrar();
  });

  document
    .getElementById("chat-cerrar")
    .addEventListener("click", cerrar);

  document.querySelectorAll("[data-abrir-chat]").forEach(enlace => {
    enlace.addEventListener("click", evento => {
      evento.preventDefault();
      abrir();
    });
  });

  function burbuja(contenido, quien, html) {
    const elemento = document.createElement("div");

    elemento.className = "burbuja " + quien;

    if (html) {
      elemento.innerHTML = contenido;
    } else {
      elemento.textContent = contenido;
    }

    log.appendChild(elemento);
    log.scrollTop = log.scrollHeight;
  }

  function tarjetas(lista) {
    return lista.map(producto => `
      <div class="rec">

        <span>
          ${esc(producto.icono)}
          <b>${esc(producto.nombre)}</b>
          <br>
          ${formatearPrecio(producto.precio)}
        </span>

        <button
          type="button"
          data-id="${producto.id}"
        >
          Agregar 🛒
        </button>

      </div>
    `).join("");
  }

  function presupuesto(texto) {
    if (!/presupuesto|tengo|menos de|maximo|hasta|\$|pesos|\bmil\b/.test(texto)) {
      return null;
    }

    const coincidencia = texto.match(
      /(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(mil|k)?/
    );

    if (!coincidencia) return null;

    let valor = parseInt(
      coincidencia[1].replace(/[.,]/g, ""),
      10
    );

    if (coincidencia[2]) {
      valor *= 1000;
    } else if (valor < 1000) {
      valor *= 1000;
    }

    return valor;
  }

  function unoPorCategoria(categorias) {
    return categorias
      .map(categoria =>
        productos
          .filter(p => p.categoria === categoria)
          .sort((a, b) => a.precio - b.precio)[0]
      )
      .filter(Boolean);
  }

  function responder(texto) {
    const t = norm(texto);

    if (/^(hola|buenas|buenos|hey|saludos|que tal)/.test(t)) {
      return "Hola 👋 Soy el asesor virtual de ALERTA360. Dime qué quieres proteger (casa, negocio), qué producto buscas o tu presupuesto, y te recomiendo opciones.";
    }

    if (/gracias|chao|adios/.test(t)) {
      return "¡Con gusto! Si necesitas algo más, aquí estoy. 🛡️";
    }

    if (/pago|pagar|tarjeta|pse|efectivo/.test(t)) {
      return "Aceptamos PSE, tarjetas de crédito y débito, y efectivo. Todos los pagos son seguros.";
    }

    if (/envio|entrega|domicilio|demora/.test(t)) {
      return "Hacemos envíos a toda Colombia. Normalmente llegan en 24 a 48 horas.";
    }

    if (/garantia|devolucion|cambio/.test(t)) {
      return "Todos los productos tienen garantía y puedes solicitar cambios o devoluciones sin complicaciones.";
    }

    if (/carrito|comprar|compra/.test(t)) {
      return "Para comprar, presiona el botón 🛒 en el producto que te guste o en las recomendaciones que te doy aquí. El contador del carrito está arriba.";
    }

    const categorias = [];

    if (/camara|video|vigilan|grabar|monitore/.test(t)) {
      categorias.push("Cámaras");
    }

    if (/alarma|sirena|ladron|robo|intrus/.test(t)) {
      categorias.push("Alarmas");
    }

    if (/sensor|movimiento|humo|incendio|fuego|puerta|ventana/.test(t)) {
      categorias.push("Sensores");
    }

    const presupuestoMaximo = presupuesto(t);

    if (presupuestoMaximo) {

      const recomendados = productos
        .filter(producto =>
          producto.precio <= presupuestoMaximo &&
          (!categorias.length || categorias.includes(producto.categoria))
        )
        .sort((a, b) => b.precio - a.precio);

      if (!recomendados.length) {
        const masBarato = productos
          .slice()
          .sort((a, b) => a.precio - b.precio)[0];

        if (!masBarato) {
          return "Por el momento no tenemos productos disponibles.";
        }

        return `Con ${formatearPrecio(presupuestoMaximo)} no alcanzo a recomendarte algo. Lo más económico es ${esc(masBarato.nombre)} por ${formatearPrecio(masBarato.precio)}.`;
      }

      return `Con ${formatearPrecio(presupuestoMaximo)} te recomiendo:` +
        tarjetas(recomendados.slice(0, 3));
    }

    if (/negocio|tienda|local|oficina|empresa|bodega/.test(t)) {
      return "Para un negocio u oficina te sugiero cámaras para vigilar y una alarma con sirena:" +
        tarjetas(unoPorCategoria(["Cámaras", "Alarmas"]));
    }

    if (/casa|hogar|apartamento|vivienda|familia/.test(t)) {
      return "Para tu hogar te recomiendo este conjunto básico: cámara, alarma y sensor:" +
        tarjetas(unoPorCategoria(["Cámaras", "Alarmas", "Sensores"]));
    }

    if (categorias.length) {
      const recomendados = productos.filter(
        p => categorias.includes(p.categoria)
      );

      if (recomendados.length) {
        return "Estas opciones pueden servirte:" +
          tarjetas(recomendados.slice(0, 3));
      }
    }

    return "No estoy seguro de haber entendido 🤔. Puedes decirme, por ejemplo: «quiero proteger mi casa», «necesito una cámara» o «tengo 200 mil de presupuesto».";
  }

  function enviar(texto) {
    texto = texto.trim();

    if (!texto) return;

    burbuja(texto, "usuario", false);

    setTimeout(() => {
      burbuja(responder(texto), "bot", true);
    }, 400);
  }

  form.addEventListener("submit", evento => {
    evento.preventDefault();

    enviar(input.value);
    input.value = "";
  });

  chips.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-q]");

    if (boton) {
      enviar(boton.dataset.q);
    }
  });

  log.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-id]");

    if (!boton) return;

    agregarAlCarrito(Number(boton.dataset.id));

    boton.textContent = "✓ Agregado";
  });

  burbuja(
    "¡Hola! 👋 Soy el asesor virtual de ALERTA360. ¿Qué quieres proteger: tu casa, tu negocio u otro lugar?",
    "bot",
    false
  );

})();

/* =====================================================
   MENÚ POR VENTANAS
   ===================================================== */
(function () {

  const vistas = document.querySelectorAll(".vista-pag");
  const todos = document.querySelectorAll("[data-vista]");
  const menu = document.querySelectorAll(".barra nav [data-vista]");

  function mostrar(nombre) {

    const sesion = sesionActual();

    // Protección de la vista administrativa.
    if (nombre === "admin" && !usuarioEsAdmin()) {
      alert("No tienes permisos para acceder al panel de administrador.");
      nombre = "inicio";
    }

    if (!document.getElementById("vista-" + nombre)) {
      nombre = "inicio";
    }

    vistas.forEach(vista => {
      vista.hidden = vista.id !== "vista-" + nombre;
    });

    menu.forEach(enlace => {
      enlace.classList.toggle(
        "activo",
        enlace.dataset.vista === nombre
      );
    });

    window.scrollTo({ top: 0 });

    try {
      history.replaceState(null, "", "#" + nombre);
    } catch (error) {
      console.error("No se pudo actualizar la dirección:", error);
    }
  }

  todos.forEach(enlace => {
    enlace.addEventListener("click", evento => {
      evento.preventDefault();

      mostrar(enlace.dataset.vista);
    });
  });

  const vistaInicial = location.hash.slice(1) || "inicio";

  mostrar(vistaInicial);

})();

/* =====================================================
   INICIO
   ===================================================== */
renderizarCategorias();
renderizarProductos();
actualizarContador();

/* =====================================================
   CARRITO DE COMPRAS Y TOTAL
   ===================================================== */

function renderizarCarrito() {
  const contenedorCarrito = document.getElementById("carrito-productos");
  const vacio = document.getElementById("carrito-vacio");
  const resumen = document.getElementById("carrito-resumen");

  if (!contenedorCarrito) return;

  const carritoGuardado = leerCarrito();

  // Si el administrador eliminó un producto, se retira del carrito.
  const carrito = carritoGuardado.filter(item =>
    productos.some(producto => producto.id === Number(item.id))
  );

  if (carrito.length !== carritoGuardado.length) {
    guardarCarrito(carrito);
  }

  contador.textContent = carrito.reduce(
    (suma, item) => suma + Number(item.cantidad),
    0
  );

  let total = 0;

  const detalle = carrito.map(item => {
    const producto = productos.find(p => p.id === Number(item.id));

    if (!producto) return "";

    const cantidad = Number(item.cantidad);
    const subtotal = producto.precio * cantidad;

    total += subtotal;

    return `
      <div class="fila-admin" style="margin-bottom:12px;">
        <div>
          <strong>${esc(producto.icono)} ${esc(producto.nombre)}</strong>
          <p>Precio: ${formatearPrecio(producto.precio)}</p>
          <p>Subtotal: <strong>${formatearPrecio(subtotal)}</strong></p>

          <button type="button" data-restar="${producto.id}">−</button>
          <strong>${cantidad}</strong>
          <button type="button" data-sumar="${producto.id}">+</button>
          <button type="button" data-quitar="${producto.id}">Eliminar</button>
        </div>
      </div>
    `;
  }).join("");

  contenedorCarrito.innerHTML = detalle;

  const tieneProductos = total > 0;

  vacio.hidden = tieneProductos;
  resumen.hidden = !tieneProductos;

  document.getElementById("carrito-subtotal").textContent =
    formatearPrecio(total);

  document.getElementById("carrito-total").textContent =
    formatearPrecio(total);
}

// Botones para cambiar cantidades y eliminar productos
document.getElementById("carrito-productos")?.addEventListener("click", evento => {
  const boton = evento.target.closest("button");

  if (!boton) return;

  const id = Number(
    boton.dataset.sumar ||
    boton.dataset.restar ||
    boton.dataset.quitar
  );

  let carrito = leerCarrito();
  const item = carrito.find(p => Number(p.id) === id);

  if (!item) return;

  if (boton.dataset.sumar !== undefined) {
    item.cantidad++;
  }

  if (boton.dataset.restar !== undefined) {
    item.cantidad--;

    if (item.cantidad <= 0) {
      carrito = carrito.filter(p => Number(p.id) !== id);
    }
  }

  if (boton.dataset.quitar !== undefined) {
    carrito = carrito.filter(p => Number(p.id) !== id);
  }

  guardarCarrito(carrito);
  actualizarContador();
  renderizarCarrito();
});

// Vaciar carrito
document.getElementById("vaciar-carrito")?.addEventListener("click", () => {
  if (!confirm("¿Deseas vaciar todo el carrito?")) return;

  guardarCarrito([]);
  actualizarContador();
  renderizarCarrito();
});

// Mostrar carrito al cargar la tienda
renderizarCarrito();