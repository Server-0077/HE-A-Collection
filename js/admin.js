/* ===== HE&A Collection — Administración ===== */

const STORAGE_PRODUCTS = 'hea_products_session';
const STORAGE_AUTH = 'hea_admin_auth';

let productos = [];
let editingProductId = null;
let credenciales = null;

const loginScreen = document.getElementById('loginScreen');
const adminApp = document.getElementById('adminApp');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const adminForm = document.getElementById('adminForm');
const adminTableBody = document.getElementById('adminTableBody');

function rutaImagen(nombre) {
  const limpio = nombre.trim().replace(/^img\//, '');
  return `img/${limpio}`;
}

function nombreImagen(ruta) {
  return ruta.replace(/^img\//, '');
}

/* ===== Autenticación ===== */
async function cargarCredenciales() {
  const response = await fetch('cuenta/cuenta.json');
  if (!response.ok) throw new Error('No se pudo cargar cuenta/cuenta.json');
  const data = await response.json();
  credenciales = data.cuenta;
}

function estaAutenticado() {
  return sessionStorage.getItem(STORAGE_AUTH) === 'true';
}

function mostrarLogin() {
  loginScreen.classList.remove('hidden');
  adminApp.classList.add('hidden');
}

function mostrarPanel() {
  loginScreen.classList.add('hidden');
  adminApp.classList.remove('hidden');
}

async function iniciarSesion(usuario, contrasena) {
  if (!credenciales) await cargarCredenciales();

  if (usuario === credenciales.usuario && contrasena === credenciales.contrasena) {
    sessionStorage.setItem(STORAGE_AUTH, 'true');
    loginError.classList.add('hidden');
    mostrarPanel();
    await cargarProductos();
    return true;
  }

  loginError.classList.remove('hidden');
  return false;
}

function cerrarSesion() {
  sessionStorage.removeItem(STORAGE_AUTH);
  loginForm.reset();
  loginError.classList.add('hidden');
  mostrarLogin();
}

/* ===== Productos ===== */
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
    renderizarTablaAdmin();
  } catch (error) {
    adminTableBody.innerHTML = `
      <tr><td colspan="4" style="text-align:center;color:var(--text-muted)">
        Error al cargar productos.
      </td></tr>`;
    console.error(error);
  }
}

function guardarProductosSesion() {
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(productos));
}

function formatPrecio(precio) {
  return `$${Number(precio).toFixed(2)}`;
}

function renderizarTablaAdmin() {
  if (productos.length === 0) {
    adminTableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">Sin productos</td></tr>';
    return;
  }

  adminTableBody.innerHTML = productos.map(p => `
    <tr>
      <td>${p.id}</td>
      <td>${p.nombre}</td>
      <td>${formatPrecio(p.precio)}</td>
      <td>
        <div class="admin-table__actions">
          <button class="btn btn--outline btn--sm btn-editar" data-id="${p.id}">Editar</button>
          <button class="btn btn--danger btn--sm btn-eliminar" data-id="${p.id}">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');

  adminTableBody.querySelectorAll('.btn-editar').forEach(btn => {
    btn.addEventListener('click', () => editarProducto(Number(btn.dataset.id)));
  });

  adminTableBody.querySelectorAll('.btn-eliminar').forEach(btn => {
    btn.addEventListener('click', () => eliminarProducto(Number(btn.dataset.id)));
  });
}

function obtenerSiguienteId() {
  if (productos.length === 0) return 1;
  return Math.max(...productos.map(p => p.id)) + 1;
}

function resetearFormularioAdmin() {
  editingProductId = null;
  adminForm.reset();
  document.getElementById('adminFormTitle').textContent = 'Agregar Producto';
  document.getElementById('adminSubmitBtn').textContent = 'Agregar';
  document.getElementById('adminCancelBtn').classList.add('hidden');
}

function editarProducto(id) {
  const producto = productos.find(p => p.id === id);
  if (!producto) return;

  editingProductId = id;
  document.getElementById('adminProductId').value = id;
  document.getElementById('adminNombre').value = producto.nombre;
  document.getElementById('adminPrecio').value = producto.precio;
  document.getElementById('adminImagen').value = nombreImagen(producto.imagen);
  document.getElementById('adminDescripcion').value = producto.descripcion;
  document.getElementById('adminFormTitle').textContent = 'Editar Producto';
  document.getElementById('adminSubmitBtn').textContent = 'Guardar cambios';
  document.getElementById('adminCancelBtn').classList.remove('hidden');
}

function eliminarProducto(id) {
  if (!confirm('¿Eliminar este producto del catálogo?')) return;
  productos = productos.filter(p => p.id !== id);
  guardarProductosSesion();
  renderizarTablaAdmin();
}

function manejarSubmitAdmin(e) {
  e.preventDefault();

  const datos = {
    nombre: document.getElementById('adminNombre').value.trim(),
    precio: parseFloat(document.getElementById('adminPrecio').value),
    imagen: rutaImagen(document.getElementById('adminImagen').value),
    descripcion: document.getElementById('adminDescripcion').value.trim()
  };

  if (editingProductId !== null) {
    const index = productos.findIndex(p => p.id === editingProductId);
    if (index !== -1) {
      productos[index] = { ...productos[index], ...datos };
    }
  } else {
    productos.push({ id: obtenerSiguienteId(), ...datos });
  }

  guardarProductosSesion();
  resetearFormularioAdmin();
  renderizarTablaAdmin();
}

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const usuario = document.getElementById('loginUsuario').value.trim();
  const contrasena = document.getElementById('loginContrasena').value;
  await iniciarSesion(usuario, contrasena);
});

document.getElementById('logoutBtn').addEventListener('click', cerrarSesion);
adminForm.addEventListener('submit', manejarSubmitAdmin);
document.getElementById('adminCancelBtn').addEventListener('click', resetearFormularioAdmin);

document.addEventListener('DOMContentLoaded', async () => {
  if (estaAutenticado()) {
    mostrarPanel();
    await cargarProductos();
  } else {
    mostrarLogin();
    try {
      await cargarCredenciales();
    } catch (error) {
      loginError.textContent = 'Error al cargar credenciales.';
      loginError.classList.remove('hidden');
      console.error(error);
    }
  }
});
