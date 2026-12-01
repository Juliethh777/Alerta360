// ---------- Datos: lista de productos ----------
const productos = [
  { id: "p1",  nombre: "Cámara Wi-Fi interior 2K",       categoria: "Cámaras",    icono: "📷", precio: 129000, desc: "Visión nocturna, audio bidireccional y detección de movimiento." },
  { id: "p2",  nombre: "Cámara exterior 4MP",            categoria: "Cámaras",    icono: "📹", precio: 289000, desc: "Resistente a la lluvia, ideal para fachadas y parqueaderos." },
  { id: "p3",  nombre: "Cámara domo 360°",               categoria: "Cámaras",    icono: "🎥", precio: 199000, desc: "Giro panorámico y seguimiento automático de movimiento." },
  { id: "p4",  nombre: "Alarma inalámbrica con sirena",  categoria: "Alarmas",    icono: "🚨", precio: 179000, desc: "Sirena de 110 dB, control remoto y aviso a tu celular." },
  { id: "p5",  nombre: "Panel de alarma con teclado",    categoria: "Alarmas",    icono: "🔔", precio: 349000, desc: "Central para hasta 32 zonas, con batería de respaldo." },
  { id: "p6",  nombre: "Sirena exterior con luz",        categoria: "Alarmas",    icono: "📢", precio: 99000,  desc: "Alerta sonora y luminosa para disuadir intrusos." },
  { id: "p7",  nombre: "Sensor de movimiento PIR",       categoria: "Sensores",   icono: "📡", precio: 59000,  desc: "Detecta presencia hasta 10 metros, con bajo consumo." },
  { id: "p8",  nombre: "Sensor de puerta y ventana",     categoria: "Sensores",   icono: "🚪", precio: 39000,  desc: "Avisa al instante cuando se abre un acceso." },
  { id: "p9",  nombre: "Sensor de humo y gas",           categoria: "Sensores",   icono: "🔥", precio: 89000,  desc: "Protección contra incendios y fugas de gas." },
  { id: "p10", nombre: "Cerradura inteligente",          categoria: "Accesorios", icono: "🔐", precio: 459000, desc: "Acceso por huella, clave y aplicación." },
  { id: "p11", nombre: "Timbre con video",               categoria: "Accesorios", icono: "🔔", precio: 219000, desc: "Mira y habla con quien llega desde tu celular." },
  { id: "p12", nombre: "Disco duro 2 TB",                categoria: "Accesorios", icono: "💾", precio: 249000, desc: "Almacenamiento continuo para grabar tus cámaras." }
];

// ---------- Utilidad: 129000 -> "$129.000" ----------
function pesos(numero) {
  return "$" + numero.toLocaleString("es-CO");
}

// ---------- Dibujar las tarjetas ----------
const contenedorProductos = document.getElementById("lista-productos");

function pintarProductos(categoria) {
  contenedorProductos.innerHTML = "";

  const lista = productos.filter(function (p) {
    return categoria === "Todos" || p.categoria === categoria;
  });

  lista.forEach(function (p) {
    contenedorProductos.innerHTML += `
      <article class="tarjeta">
        <div class="icono">${p.icono}</div>
        <span class="etiqueta">${p.categoria}</span>
        <h3>${p.nombre}</h3>
        <p class="desc">${p.desc}</p>
        <p class="precio">${pesos(p.precio)}</p>
        <button type="button" class="btn-neon" data-id="${p.id}">Agregar al carrito</button>
      </article>`;
  });
}

// ---------- Botones de filtro ----------
const contenedorFiltros = document.getElementById("filtros");
const categorias = ["Todos", "Cámaras", "Alarmas", "Sensores", "Accesorios"];

function pintarFiltros(activa) {
  contenedorFiltros.innerHTML = "";

  categorias.forEach(function (cat) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = cat;
    boton.className = "filtro" + (cat === activa ? " activo" : "");

    boton.addEventListener("click", function () {
      pintarFiltros(cat);
      pintarProductos(cat);
    });

    contenedorFiltros.appendChild(boton);
  });
}

// ---------- Al abrir la página ----------
pintarFiltros("Todos");
pintarProductos("Todos");