// Lista fija de productos disponibles
const CATALOGO = [
  { id: 1, nombre: "Teclado Mecánico", precio: 45 },
  { id: 2, nombre: "Mouse Inalámbrico", precio: 25 },
  { id: 3, nombre: "Base Refrigerante", precio: 30 },
  { id: 4, nombre: "Audífonos USB-C", precio: 35 }
];

const IVA = 0.15;

// ============================================================================
// 1. FUENTE ÚNICA DE VERDAD (Estado de la aplicación)
// Aquí guardamos los datos principales en un solo lugar.
// Así, el encabezado, el carrito y el resumen siempre leen la misma información.
// ============================================================================
const estado = {
  filtro: "",          // Lo que el usuario escribe en el buscador
  carrito: [],         // Productos agregados: { id, nombre, precio, cantidad }
  enviando: false,     // Verdadero mientras se simula el envío del pedido
  mensaje: ""          // Texto de estado para el usuario
};

// ============================================================================
// 2. SUSCRIPCIÓN Y NOTIFICACIÓN (Idea básica de Observer / Pub-Sub)
// Guardamos las funciones que dibujan la pantalla.
// Cada vez que cambiamos el estado, llamamos a `actualizarPantalla()` para
// avisarles que deben refrescar la vista con los nuevos datos.
// ============================================================================
const vistasSuscritas = [];

function suscribirVista(funcionVista) {
  vistasSuscritas.push(funcionVista);
}

function actualizarPantalla() {
  for (let i = 0; i < vistasSuscritas.length; i++) {
    vistasSuscritas[i]();
  }
}

// ============================================================================
// 3. DATOS DERIVADOS (Valores calculados)
// En lugar de guardar el subtotal, el IVA o el total como variables separadas
// que puedan desactualizarse, los calculamos a partir de `estado.carrito`.
// ============================================================================
function obtenerProductosFiltrados() {
  const texto = estado.filtro.trim().toLowerCase();
  if (texto === "") {
    return CATALOGO;
  }

  const filtrados = [];
  for (let i = 0; i < CATALOGO.length; i++) {
    const producto = CATALOGO[i];
    if (producto.nombre.toLowerCase().includes(texto)) {
      filtrados.push(producto);
    }
  }
  return filtrados;
}

function calcularTotales() {
  let cantidadTotal = 0;
  let subtotal = 0;

  for (let i = 0; i < estado.carrito.length; i++) {
    const item = estado.carrito[i];
    cantidadTotal += item.cantidad;
    subtotal += item.precio * item.cantidad;
  }

  const impuesto = subtotal * IVA;
  const total = subtotal + impuesto;

  return {
    cantidadTotal: cantidadTotal,
    subtotal: subtotal,
    impuesto: impuesto,
    total: total
  };
}

// ============================================================================
// 4. ACCIONES (Evento -> Cambio de estado -> Notificación)
// Estas funciones solo cambian `estado` y llaman a `actualizarPantalla()`.
// ============================================================================
function agregarProducto(producto) {
  let encontrado = false;

  for (let i = 0; i < estado.carrito.length; i++) {
    if (estado.carrito[i].id === producto.id) {
      estado.carrito[i].cantidad += 1;
      encontrado = true;
      break;
    }
  }

  if (!encontrado) {
    estado.carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      cantidad: 1
    });
  }

  estado.mensaje = "";
  actualizarPantalla();
}

function cambiarCantidad(idProducto, cambio) {
  for (let i = 0; i < estado.carrito.length; i++) {
    if (estado.carrito[i].id === idProducto) {
      estado.carrito[i].cantidad += cambio;

      // Si la cantidad llega a 0 o menos, quitamos el producto del carrito
      if (estado.carrito[i].cantidad <= 0) {
        estado.carrito.splice(i, 1);
      }
      break;
    }
  }

  actualizarPantalla();
}

function vaciarCarrito() {
  estado.carrito = [];
  estado.mensaje = "Carrito vacío.";
  actualizarPantalla();
}

function confirmarPedido() {
  if (estado.carrito.length === 0 || estado.enviando) {
    return;
  }

  // 1. Cambiamos el estado a "enviando" y actualizamos la pantalla
  estado.enviando = true;
  estado.mensaje = "Enviando pedido...";
  actualizarPantalla();

  // 2. Simulamos una espera (como si habláramos con un servidor)
  const totales = calcularTotales();
  setTimeout(function () {
    estado.carrito = [];
    estado.enviando = false;
    estado.mensaje = "Pedido confirmado ($" + totales.total.toFixed(2) + ").";
    actualizarPantalla();
  }, 800);
}

// ============================================================================
// 5. FUNCIONES QUE DIBUJAN LA INTERFAZ (UI = f(estado))
// Leen `estado` y muestran lo que corresponde en pantalla.
// ============================================================================
function mostrarCatalogo() {
  const contenedor = document.getElementById("catalogo-lista");
  const productos = obtenerProductosFiltrados();

  if (productos.length === 0) {
    contenedor.innerHTML = "<p>No se encontraron productos.</p>";
    return;
  }

  let html = "";
  for (let i = 0; i < productos.length; i++) {
    const prod = productos[i];
    html += `
      <div class="row">
        <span>${prod.nombre} ($${prod.precio.toFixed(2)})</span>
        <button type="button" data-id="${prod.id}">Agregar</button>
      </div>
    `;
  }
  contenedor.innerHTML = html;

  // Conectamos el clic de cada botón "Agregar"
  const botones = contenedor.querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].addEventListener("click", function () {
      const id = Number(botones[i].getAttribute("data-id"));
      const productoElegido = CATALOGO.find(function (p) {
        return p.id === id;
      });
      agregarProducto(productoElegido);
    });
  }
}

function mostrarCarrito() {
  const lista = document.getElementById("carrito-lista");
  const totales = calcularTotales();

  // Actualizamos contador superior, etiqueta y montos calculados
  document.getElementById("header-count").textContent = totales.cantidadTotal;
  document.getElementById("resumen-badge").textContent =
    totales.cantidadTotal + (totales.cantidadTotal === 1 ? " ítem" : " ítems");
  document.getElementById("subtotal").textContent = totales.subtotal.toFixed(2);
  document.getElementById("impuesto").textContent = totales.impuesto.toFixed(2);
  document.getElementById("total").textContent = totales.total.toFixed(2);

  // Actualizamos botón de confirmar y mensaje de estado
  const btnConfirmar = document.getElementById("btn-confirmar");
  btnConfirmar.disabled = estado.carrito.length === 0 || estado.enviando;
  btnConfirmar.textContent = estado.enviando ? "Enviando..." : "Confirmar pedido";
  document.getElementById("estado-pedido").textContent = estado.mensaje;

  if (estado.carrito.length === 0) {
    lista.innerHTML = "<p>Carrito vacío.</p>";
    return;
  }

  let html = "";
  for (let i = 0; i < estado.carrito.length; i++) {
    const item = estado.carrito[i];
    const importeItem = item.precio * item.cantidad;
    html += `
      <div class="row">
        <span>${item.nombre} x${item.cantidad} ($${importeItem.toFixed(2)})</span>
        <span>
          <button type="button" data-op="restar" data-id="${item.id}">-</button>
          <button type="button" data-op="sumar" data-id="${item.id}">+</button>
        </span>
      </div>
    `;
  }
  lista.innerHTML = html;

  // Conectamos los botones "+" y "-" de cada producto
  const botonesCantidad = lista.querySelectorAll("button");
  for (let i = 0; i < botonesCantidad.length; i++) {
    botonesCantidad[i].addEventListener("click", function () {
      const id = Number(botonesCantidad[i].getAttribute("data-id"));
      const operacion = botonesCantidad[i].getAttribute("data-op");
      const cambio = operacion === "sumar" ? 1 : -1;
      cambiarCantidad(id, cambio);
    });
  }
}

function mostrarEstadoEnVivo() {
  document.getElementById("estado-debug").textContent = JSON.stringify(estado, null, 2);
}

// ============================================================================
// 6. REGISTRO DE VISTAS, EVENTOS PRINCIPALES Y ARRANQUE
// ============================================================================
suscribirVista(mostrarCatalogo);
suscribirVista(mostrarCarrito);
suscribirVista(mostrarEstadoEnVivo);

document.getElementById("filtro-input").addEventListener("input", function (evento) {
  estado.filtro = evento.target.value;
  actualizarPantalla();
});

document.getElementById("btn-confirmar").addEventListener("click", confirmarPedido);
document.getElementById("btn-limpiar").addEventListener("click", vaciarCarrito);

// Dibujamos la pantalla por primera vez al cargar la página
actualizarPantalla();