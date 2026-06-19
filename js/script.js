/* ===== HE&A Collection — Catálogo ===== */

const STORAGE_CART = 'hea_cart';
const STORAGE_PRODUCTS = 'hea_products_session';
const WHATSAPP_NUMBER = '50379192998';

let productos = [];
let carrito = [];

const productsGrid = document.getElementById('productsGrid');
const productCount = document.getElementById('productCount');
const cartBadge = document.getElementById('cartBadge');
const cartItems = document.getElementById('cartItems');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const cartPanel = document.getElementById('cartPanel');
const cartBackdrop = document.getElementById('cartBackdrop');
const detailModal = document.getElementById('detailModal');
const detailModalBody = document.getElementById('detailModalBody');
const checkoutModal = document.getElementById('checkoutModal');

function rutaImagen(imagen) {
  if (!imagen) return '';
  if (imagen.startsWith('img/')) return imagen;
  return `img/${imagen}`;
}

async function cargarProductos() {
  try {
    const sessionData = localStorage.getItem(STORAGE_PRODUCTS);
    if (sessionData) {
      productos = JSON.parse(sessionData);
    } else {
      const response = await fetch('productos/productos.json');
      if (!response.ok) throw new Error('No se pudo cargar el catálogo');
      const data = await response.json();
      productos = data.productos;
    }
    renderizarProductos();
  } catch (error) {
    productsGrid.innerHTML = `
      <div class="loading">
        Error al cargar el catálogo. Verifica que productos/productos.json exista.
      </div>`;
    console.error(error);
  }
}

function formatPrecio(precio) {
  return `$${Number(precio).toFixed(2)}`;
}

function renderizarProductos() {
  if (productos.length === 0) {
    productsGrid.innerHTML = '<div class="loading">No hay productos disponibles.</div>';
    productCount.textContent = '0 productos';
    return;
  }

  productCount.textContent = `${productos.length} producto${productos.length !== 1 ? 's' : ''}`;

  productsGrid.innerHTML = productos.map(p => `
    <article class="product-card" data-id="${p.id}">
      <div class="product-card__image-wrap">
        <img class="product-card__image" src="${rutaImagen(p.imagen)}" alt="${p.nombre}" loading="lazy">
      </div>
      <div class="product-card__body">
        <h3 class="product-card__name">${p.nombre}</h3>
        <p class="product-card__price">${formatPrecio(p.precio)}</p>
        <div class="product-card__actions">
          <button class="btn btn--outline btn-detalles" data-id="${p.id}">Detalles</button>
          <button class="btn btn--gold btn-agregar" data-id="${p.id}">Agregar</button>
        </div>
      </div>
    </article>
  `).join('');

  productsGrid.querySelectorAll('.btn-detalles').forEach(btn => {
    btn.addEventListener('click', () => mostrarDetalle(Number(btn.dataset.id)));
  });

  productsGrid.querySelectorAll('.btn-agregar').forEach(btn => {
    btn.addEventListener('click', () => agregarAlCarrito(Number(btn.dataset.id)));
  });
}

function mostrarDetalle(id) {
  const producto = productos.find(p => p.id === id);
  if (!producto) return;

  detailModalBody.innerHTML = `
    <div class="modal-detail">
      <img class="modal-detail__image" src="${rutaImagen(producto.imagen)}" alt="${producto.nombre}">
      <h3 class="modal-detail__name">${producto.nombre}</h3>
      <p class="modal-detail__price">${formatPrecio(producto.precio)}</p>
      <p class="modal-detail__desc">${producto.descripcion}</p>
      <button class="btn btn--gold btn--full" id="modalAddCart" data-id="${producto.id}">
        Agregar al carrito
      </button>
    </div>
  `;

  document.getElementById('modalAddCart').addEventListener('click', () => {
    agregarAlCarrito(producto.id);
    cerrarModal(detailModal);
  });

  abrirModal(detailModal);
}

function cargarCarrito() {
  const saved = localStorage.getItem(STORAGE_CART);
  carrito = saved ? JSON.parse(saved) : [];
  actualizarCarritoUI();
}

function guardarCarrito() {
  localStorage.setItem(STORAGE_CART, JSON.stringify(carrito));
}

function agregarAlCarrito(id) {
  const producto = productos.find(p => p.id === id);
  if (!producto) return;

  const existente = carrito.find(item => item.id === id);
  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarritoUI();
  abrirCarrito();
}

function cambiarCantidad(id, delta) {
  const item = carrito.find(i => i.id === id);
  if (!item) return;

  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(i => i.id !== id);
  }

  guardarCarrito();
  actualizarCarritoUI();
}

function eliminarDelCarrito(id) {
  carrito = carrito.filter(i => i.id !== id);
  guardarCarrito();
  actualizarCarritoUI();
}

function calcularTotales() {
  const subtotal = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  return { subtotal, total: subtotal };
}

function actualizarCarritoUI() {
  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  cartBadge.textContent = totalItems;

  if (carrito.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Tu carrito está vacío</p>';
    checkoutBtn.disabled = true;
  } else {
    cartItems.innerHTML = carrito.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <img class="cart-item__image" src="${rutaImagen(item.imagen)}" alt="${item.nombre}">
        <div class="cart-item__info">
          <p class="cart-item__name">${item.nombre}</p>
          <p class="cart-item__price">${formatPrecio(item.precio)} c/u</p>
          <div class="cart-item__controls">
            <button class="qty-btn qty-minus" data-id="${item.id}">−</button>
            <span class="cart-item__qty">${item.cantidad}</span>
            <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
          </div>
          <p class="cart-item__subtotal">Subtotal: ${formatPrecio(item.precio * item.cantidad)}</p>
        </div>
        <button class="cart-item__remove" data-id="${item.id}" aria-label="Eliminar">&times;</button>
      </div>
    `).join('');

    cartItems.querySelectorAll('.qty-minus').forEach(btn => {
      btn.addEventListener('click', () => cambiarCantidad(Number(btn.dataset.id), -1));
    });
    cartItems.querySelectorAll('.qty-plus').forEach(btn => {
      btn.addEventListener('click', () => cambiarCantidad(Number(btn.dataset.id), 1));
    });
    cartItems.querySelectorAll('.cart-item__remove').forEach(btn => {
      btn.addEventListener('click', () => eliminarDelCarrito(Number(btn.dataset.id)));
    });

    checkoutBtn.disabled = false;
  }

  const { subtotal, total } = calcularTotales();
  cartSubtotal.textContent = formatPrecio(subtotal);
  cartTotal.textContent = formatPrecio(total);
}

function abrirCarrito() {
  cartPanel.classList.add('open');
  cartBackdrop.classList.remove('hidden');
}

function cerrarCarrito() {
  cartPanel.classList.remove('open');
  cartBackdrop.classList.add('hidden');
}

function generarMensajeWhatsApp(nombreCliente) {
  const { total } = calcularTotales();
  let mensaje = `*Pedido HE&A Collection*\n\n`;
  mensaje += `*Cliente:* ${nombreCliente}\n\n`;
  mensaje += `*Productos:*\n`;

  carrito.forEach(item => {
    mensaje += `• ID: ${item.id} | ${item.nombre} | ${formatPrecio(item.precio)} x ${item.cantidad} = ${formatPrecio(item.precio * item.cantidad)}\n`;
  });

  mensaje += `\n*Total final:* ${formatPrecio(total)}`;
  return mensaje;
}

function enviarPedidoWhatsApp(nombreCliente) {
  const mensaje = generarMensajeWhatsApp(nombreCliente);
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, '_blank');
}

function abrirModal(modal) {
  modal.classList.remove('hidden');
}

function cerrarModal(modal) {
  modal.classList.add('hidden');
}

document.getElementById('cartToggle').addEventListener('click', abrirCarrito);
document.getElementById('cartClose').addEventListener('click', cerrarCarrito);
document.getElementById('cartBackdrop').addEventListener('click', cerrarCarrito);

document.getElementById('detailModalClose').addEventListener('click', () => cerrarModal(detailModal));
detailModal.addEventListener('click', e => {
  if (e.target === detailModal) cerrarModal(detailModal);
});

checkoutBtn.addEventListener('click', () => {
  if (carrito.length === 0) return;
  cerrarCarrito();
  document.getElementById('clientName').value = '';
  abrirModal(checkoutModal);
});

document.getElementById('checkoutModalClose').addEventListener('click', () => cerrarModal(checkoutModal));
checkoutModal.addEventListener('click', e => {
  if (e.target === checkoutModal) cerrarModal(checkoutModal);
});

document.getElementById('checkoutForm').addEventListener('submit', e => {
  e.preventDefault();
  const nombre = document.getElementById('clientName').value.trim();
  if (!nombre) return;
  enviarPedidoWhatsApp(nombre);
  cerrarModal(checkoutModal);
});

document.addEventListener('DOMContentLoaded', () => {
  cargarCarrito();
  cargarProductos();
});
