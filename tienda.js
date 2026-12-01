const productos = [
  { id: 1, nombre: "Cámara Wi-Fi interior 2K", categoria: "Cámaras", icono: "📷",
    precio: 129000, precioAnterior: 159000, tags: ["destacados", "vendidos", "ofertas"] },
  { id: 2, nombre: "Cámara exterior resistente al agua IP66", categoria: "Cámaras", icono: "📹",
    precio: 219000, tags: ["destacados", "nuevos"] },
  { id: 3, nombre: "Alarma inalámbrica con sirena 110 dB", categoria: "Alarmas", icono: "🚨",
    precio: 179000, tags: ["destacados", "vendidos"] },
  { id: 4, nombre: "Kit de alarma para puertas y ventanas", categoria: "Alarmas", icono: "🔔",
    precio: 249000, precioAnterior: 289000, tags: ["destacados", "ofertas"] },
  { id: 5, nombre: "Sensor de movimiento PIR", categoria: "Sensores", icono: "📡",
    precio: 59000, tags: ["vendidos", "nuevos"] },
  { id: 6, nombre: "Sensor de humo inteligente", categoria: "Sensores", icono: "🔥",
    precio: 89000, tags: ["destacados", "nuevos"] }
];

const iconosCategoria = { "Cámaras": "📷", "Alarmas": "🚨", "Sensores": "📡" };

const tabs = [
  { id: "destacados", nombre: "Destacados", titulo: "PRODUCTOS DESTACADOS" },
  { id: "vendidos",   nombre: "Más vendidos", titulo: "MÁS VENDIDOS" },
  { id: "nuevos",     nombre: "Nuevos", titulo: "PRODUCTOS NUEVOS" },
  { id: "ofertas",    nombre: "Ofertas", titulo: "OFERTAS DEL MES" }
];

const CLAVE_CARRITO = "alerta360_carrito";
let tabActiva = "destacados";
let categoriaActiva = null; // null = todas
let textoBusqueda = "";

const contenedor = document.getElementById("lista-productos");
const contCategorias = document.getElementById("categorias");
const contTabs = document.getElementById("tabs");
const titulo = document.getElementById("titulo-catalogo");
const buscador = document.getElementById("buscador");
const sinResultados = document.getElementById("sin-resultados");
const contador = document.getElementById("contador-carrito");

/* ---------- Utilidades ---------- */
const formatearPrecio = v => "$" + v.toLocaleString("es-CO");

function leerCarrito() {
  try { return JSON.parse(localStorage.getItem(CLAVE_CARRITO)) || []; }
  catch { return []; }
}
function guardarCarrito(c) {
  try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(c)); } catch {}
}

/* ---------- Carrito ---------- */
function actualizarContador() {
  contador.textContent = leerCarrito().reduce((s, i) => s + i.cantidad, 0);
}
function agregarAlCarrito(id) {
  const carrito = leerCarrito();
  const item = carrito.find(i => i.id === id);
  item ? item.cantidad++ : carrito.push({ id, cantidad: 1 });
  guardarCarrito(carrito);
  actualizarContador();
}

/* ---------- Render ---------- */
function renderizarCategorias() {
  const cats = [...new Set(productos.map(p => p.categoria))];
  contCategorias.innerHTML = cats.map(c => `
    <button type="button" class="cat-tile ${c === categoriaActiva ? "activo" : ""}" data-cat="${c}">
      <span>
        <strong>${c}</strong>
        <small>Ver productos →</small>
      </span>
      <em>${iconosCategoria[c] || "📦"}</em>
    </button>`).join("");
}

function renderizarTabs() {
  contTabs.innerHTML = tabs.map(t => `
    <button type="button" class="tab ${t.id === tabActiva ? "activo" : ""}" data-tab="${t.id}">${t.nombre}</button>
  `).join("");
  titulo.textContent = tabs.find(t => t.id === tabActiva).titulo;
}

function renderizarProductos() {
  const texto = textoBusqueda.trim().toLowerCase();
  const visibles = productos.filter(p =>
    p.tags.includes(tabActiva) &&
    (!categoriaActiva || p.categoria === categoriaActiva) &&
    p.nombre.toLowerCase().includes(texto)
  );

  contenedor.innerHTML = visibles.map(p => `
    <article class="prod">
      ${p.precioAnterior ? '<span class="badge">OFERTA</span>' : ""}
      <div class="prod-img">${p.icono}</div>
      <h3>${p.nombre}</h3>
      <div class="prod-pie">
        <div class="prod-precios">
          ${p.precioAnterior ? `<s>${formatearPrecio(p.precioAnterior)}</s>` : ""}
          <b>${formatearPrecio(p.precio)}</b>
        </div>
        <button type="button" class="btn-cart" data-id="${p.id}" aria-label="Agregar al carrito">🛒</button>
      </div>
    </article>
  `).join("");

  sinResultados.hidden = visibles.length > 0;
}

/* ---------- Eventos ---------- */
contCategorias.addEventListener("click", e => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  categoriaActiva = categoriaActiva === b.dataset.cat ? null : b.dataset.cat; // clic otra vez = quitar filtro
  renderizarCategorias();
  renderizarProductos();
});

contTabs.addEventListener("click", e => {
  const b = e.target.closest("[data-tab]");
  if (!b) return;
  tabActiva = b.dataset.tab;
  renderizarTabs();
  renderizarProductos();
});

buscador.addEventListener("input", () => {
  textoBusqueda = buscador.value;
  renderizarProductos();
});

contenedor.addEventListener("click", e => {
  const b = e.target.closest("[data-id]");
  if (!b) return;
  agregarAlCarrito(Number(b.dataset.id));
  b.textContent = "✓";
  setTimeout(() => (b.textContent = "🛒"), 800);
});

/* ---------- Inicio ---------- */
renderizarCategorias();
renderizarTabs();
renderizarProductos();
actualizarContador();