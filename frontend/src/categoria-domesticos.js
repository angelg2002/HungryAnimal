console.log('el maquetador de domesticos se está leyendo');

// Variable global para guardar los productos domésticos
let articulosDomesticos = [];

// 1. CONEXIÓN: Carga los productos con fallback a JSON local
async function cargarProductosDomesticos() {
  try {
    const respuesta = await fetch('https://hungry-animal-api.onrender.com/api/productos');
    if (!respuesta.ok) throw new Error('Backend no disponible');
    const todosLosProductos = await respuesta.json();
    articulosDomesticos = todosLosProductos.filter(articulo => articulo.categoria === 'domestico');
  } catch (error) {
    console.warn('Backend no disponible, cargando desde productos.json local:', error.message);
    try {
      const respuestaLocal = await fetch('./productos.json');
      const todosLosProductos = await respuestaLocal.json();
      articulosDomesticos = todosLosProductos.filter(articulo => articulo.categoria === 'domestico');
    } catch (errorLocal) {
      console.error('Error al cargar productos.json local:', errorLocal);
      return;
    }
  }

  maquetadordeproductosC(articulosDomesticos);
}

// 2. MAQUETACIÓN (Ahora recibe los artículos por parámetro)
function maquetadordeproductosC(articulos) {
  const contenedorCD = document.getElementById('contenedor-domesticos');
  if (!contenedorCD || !articulos) return;

  if (articulos.length === 0) {
    contenedorCD.innerHTML = `<p>no hay productos domesticos para mostrar</p>`;
    return;
  }

  let htmlString = '';

  articulos.forEach(articulo => {
    const presentaciones = Array.isArray(articulo.presentaciones) && articulo.presentaciones.length
      ? articulo.presentaciones
      : [{ nombre: 'Única', precio: Number(articulo.precio) || 0 }];

    const precioBase = Number(presentaciones[0]?.precio ?? articulo.precio ?? 0);
    const nombrePresentacionBase = String(presentaciones[0]?.nombre || 'Única');

    const botonesOpciones = presentaciones.map((pres, index) => {
      const nombrePres = String(pres?.nombre || 'Única').replace(/'/g, "\\'");
      const precioPres = Number(pres?.precio ?? precioBase);

      return `
            <button onclick="seleccionarOpcionD(${articulo.id}, ${precioPres}, '${nombrePres}', this)" 
                    class="boton-opcion border border-lime-800 rounded px-2 py-1 text-xs ${index === 0 ? 'bg-lime-800 text-white' : 'text-lime-800'}">
                ${nombrePres}
            </button>
        `;
    }).join('');

    htmlString += `
            <div class="tarjeta-contenedor bg-white p-4 rounded-2xl shadow flex flex-col gap-4 hover:-translate-y-1 hover:shadow-lg duration-200">
                <a href="detalleProducto.html?id=${articulo.id}">
                    <img src="${articulo.img || './galery/default-product.png'}" alt="${articulo.nombre || 'Producto'}" class="w-full h-40 rounded-lg object-cover">
                    <h3 class="font-bold">${articulo.nombre || 'Producto sin nombre'}</h3>
                    <h3>⭐⭐⭐⭐⭐</h3>
                    <h4 id="precio-${articulo.id}" class="text-lime-800 font-bold">$${precioBase.toLocaleString()}</h4>
                </a>

                <div class="flex gap-2 mt-2" id="grupo-botones-${articulo.id}">
                    ${botonesOpciones}
                </div>

                <button id="btn-add-${articulo.id}"                        
                        data-precio-elegido="${precioBase}"
                        data-presentacion-elegida="${nombrePresentacionBase}"
                        class="w-full h-10 bg-lime-800 hover:bg-lime-900 transition-colors rounded text-amber-100 mt-auto">
                    Agregar al carrito
                </button>
            </div>
        `;
  });
  contenedorCD.innerHTML = htmlString;
  activarBotonesCarrito();
}

// 3. SELECCIÓN DE OPCIÓN
window.seleccionarOpcionD = (idProducto, precioNuevo, nombrePres, botonTocado) => {
  const etiquetaPrecio = document.getElementById(`precio-${idProducto}`);
  if (etiquetaPrecio) etiquetaPrecio.innerText = `$${precioNuevo.toLocaleString()}`;

  const btnAgregar = document.getElementById(`btn-add-${idProducto}`);
  if (btnAgregar) {
    btnAgregar.setAttribute('data-precio-elegido', precioNuevo);
    btnAgregar.setAttribute('data-presentacion-elegida', nombrePres);
  }

  const botones = botonTocado.parentElement.querySelectorAll('.boton-opcion');
  botones.forEach(btn => {
    btn.classList.remove('bg-lime-800', 'text-white');
    btn.classList.add('text-lime-800');
  });
  botonTocado.classList.add('bg-lime-800', 'text-white');
  botonTocado.classList.remove('text-lime-800');
};

// 4. BOTONES DE CARRITO
function activarBotonesCarrito() {
  const botones = document.querySelectorAll('[id^="btn-add-"]');

  botones.forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.id.split('-').pop());
      const precioElegido = Number(btn.getAttribute('data-precio-elegido'));
      const presentacionElegida = btn.getAttribute('data-presentacion-elegida');

      // Ahora busca en la variable que trajo el fetch
      const articuloOriginal = articulosDomesticos.find(a => a.id === id);

      const carrito = JSON.parse(localStorage.getItem('carrito')) || [];

      const indice = carrito.findIndex(p =>
        p.id === id && p.presentacion === presentacionElegida
      );

      if (indice !== -1) {
        carrito[indice].cantidad++;
      } else {
        carrito.push({
          ...articuloOriginal,
          precio: precioElegido,
          presentacion: presentacionElegida,
          cantidad: 1
        });
      }

      localStorage.setItem('carrito', JSON.stringify(carrito));

      if (typeof updatecirclecard === 'function') {
        updatecirclecard();
      }

      btn.innerText = '¡Agregado! ✅';
      setTimeout(() => btn.innerText = 'Agregar al carrito', 1000);
    });
  });
}

// 5. INICIALIZACIÓN: El flujo empieza con el fetch
document.addEventListener('DOMContentLoaded', cargarProductosDomesticos);