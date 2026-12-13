import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch, urlImagen } from '../services/api'
import { esStaff, useUsuario } from '../services/sesion'


const EVENTO_CARRITO = 'carrito-actualizado'


export function leerCarrito() {
  try {
    return JSON.parse(localStorage.getItem('carrito')) || []
  } catch {
    return []
  }
}


function guardarCarrito(carrito) {
  localStorage.setItem('carrito', JSON.stringify(carrito))
  window.dispatchEvent(new Event(EVENTO_CARRITO)) 
}


export function useCarrito() {
  const [carrito, setCarrito] = useState(leerCarrito)

  useEffect(() => {
    const sincronizar = () => setCarrito(leerCarrito())
    window.addEventListener(EVENTO_CARRITO, sincronizar)
    window.addEventListener('storage', sincronizar) 
    return () => {
      window.removeEventListener(EVENTO_CARRITO, sincronizar)
      window.removeEventListener('storage', sincronizar)
    }
  }, [])

  return carrito
}


export function contarEnCarrito(carrito, id_producto) {
  return carrito.filter((p) => p.id_producto === id_producto).length
}


export function agregar(carrito, nombre, precio, id_producto, stock) {
  if (contarEnCarrito(carrito, id_producto) >= stock) {
    alert('No queda más stock de ' + nombre)
    return carrito
  }
  const nuevo = [...carrito, { nombre, precio, id_producto }]
  guardarCarrito(nuevo)
  return nuevo
}

export function quitar(carrito, index) {
  const nuevo = carrito.filter((_, i) => i !== index)
  guardarCarrito(nuevo)
  return nuevo
}

export function vaciar() {
  guardarCarrito([])
  return []
}


const formatearPrecio = (valor) => Number(valor).toLocaleString('es-CL')


// Precio que paga el cliente.
// - Esquema nuevo (tu SQL): `precio` ya es el precio de liquidación y `precio_original` el de antes.
// - Esquema anterior: `precio` es el normal y `precio_oferta` el rebajado.
export const precioFinal = (producto) =>
  producto.en_oferta && producto.precio_oferta ? Number(producto.precio_oferta) : Number(producto.precio)

// Precio "antes" (tachado) si corresponde, o null si no hay rebaja.
export const precioAntes = (producto) => {
  const final = precioFinal(producto)
  const original = Number(producto.precio_original)
  if (original > final) return original
  const normal = Number(producto.precio)
  if (normal > final) return normal
  return null
}

const rutaImagenProducto = (img) => urlImagen(img, 'productos')


const normalizar = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

export function filtrarProductos(productos, busqueda) {
  const t = normalizar(busqueda)
  if (!t) return productos
  return productos.filter((p) => {
    const textoProducto = [p.nombre, p.descripcion, p.codigo_producto, p.nombre_categoria]
      .map(normalizar)
      .join(' ')
    return textoProducto.includes(t)
  })
}


// Imagen del producto; si no tiene o no carga, muestra un recuadro neutro (sin logo)
export function ImagenProducto({ producto }) {
  const [fallo, setFallo] = useState(false)
  if (!producto.imagen_principal || fallo) {
    return <div className="lb-sin-imagen" aria-label={'Sin imagen de ' + producto.nombre}>Sin imagen</div>
  }
  return (
    <img
      src={rutaImagenProducto(producto.imagen_principal)}
      alt={producto.nombre}
      onError={() => setFallo(true)}
    />
  )
}

export function TarjetaProducto({ producto, deshabilitado, onAgregar }) {
  // Admin y vendedor solo consultan: no pueden comprar
  const staff = esStaff(useUsuario())
  const antes = precioAntes(producto)
  const final = precioFinal(producto)
  const descuento = antes ? Math.round((1 - final / antes) * 100) : 0
  const sinStock = Number(producto.stock) <= 0
  const pocoStock = !sinStock && Number(producto.stock) <= Number(producto.stock_critico || 0)

  return (
    <div className="col-12 col-sm-6 col-lg-3">
      <div className="card h-100 lb-producto">
        <div className="lb-producto-img">
          {descuento > 0 && <span className="lb-producto-badge">-{descuento}%</span>}
          <ImagenProducto producto={producto} />
        </div>
        <div className="card-body d-flex flex-column">
          {producto.nombre_categoria && <small className="lb-producto-cat">{producto.nombre_categoria}</small>}
          <h5 className="card-title lb-producto-nombre">{producto.nombre}</h5>
          {producto.descripcion && <p className="card-text lb-producto-desc">{producto.descripcion}</p>}

          <div className="lb-producto-precio">
            <span className="lb-precio-final">${formatearPrecio(final)}</span>
            {antes && <span className="lb-precio-antes">${formatearPrecio(antes)}</span>}
          </div>
          {sinStock && <small className="text-danger fw-semibold mb-2">Agotado</small>}
          {pocoStock && <small className="lb-poco-stock mb-2">¡Últimas {producto.stock} unidades!</small>}

          <div className="mt-auto d-flex gap-2">
            <Link to={`/producto/${producto.id_producto}`} className={`btn flex-fill ${staff ? 'btn-lb-primary' : 'btn-outline-dark'}`}>
              Ver detalle
            </Link>
            {!staff && (
              <button
                id={`btnAgregar${producto.id_producto}`}
                onClick={onAgregar}
                disabled={deshabilitado || sinStock}
                className="btn btn-lb-primary flex-fill"
              >
                Agregar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Productos() {
  const carrito = useCarrito()
  const [searchParams, setSearchParams] = useSearchParams()
  const [productos, setProductos] = useState([])
  const [busqueda, setBusqueda] = useState(() => searchParams.get('q') || '')
  const [error, setError] = useState(false)
  const [cargando, setCargando] = useState(true)


  useEffect(() => {
    setBusqueda(searchParams.get('q') || '')
  }, [searchParams])


  useEffect(() => {
    apiFetch('/api/productos')
      .then((respuesta) => respuesta.json())
      .then((datos) => setProductos(Array.isArray(datos) ? datos : []))
      .catch((err) => {
        console.log('Error al traer los productos:', err)
        setError(true)
      })
      .finally(() => setCargando(false))
  }, [])

  const cambiarBusqueda = (valor) => {
    setBusqueda(valor)
    if (valor.trim()) {
      setSearchParams({ q: valor }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const productosFiltrados = filtrarProductos(productos, busqueda)

  return (
    <div className="background min-vh-100">
      <div className="container py-5">
        <div className="text-center mb-4">
          <span className="lb-eyebrow">Catálogo</span>
          <h1 className="herotitulo mb-2">Nuestros productos</h1>
          <p className="lb-subtitulo">Productos esenciales a precios justos, directo de nuestra bodega.</p>
        </div>

        <div className="row justify-content-center mb-5">
          <div className="col-12 col-md-8 col-lg-6">
            <div className="input-group">
              <input
                type="search"
                id="buscadorProductos"
                className="form-control"
                aria-label="Buscar productos"
                placeholder="Buscar producto por nombre o descripción..."
                value={busqueda}
                onChange={(e) => cambiarBusqueda(e.target.value)}
              />
              {busqueda && (
                <button type="button" className="btn btn-outline-dark" onClick={() => cambiarBusqueda('')}>
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="row g-4" id="listaProductos">
          {cargando && <p className="text-center lb-mensaje">Cargando productos...</p>}
          {error && (
            <p className="text-center text-danger">
              No se pudieron cargar los productos. Revisa que el backend esté encendido.
            </p>
          )}
          {!cargando && !error && productos.length === 0 && (
            <p className="text-center lb-mensaje">
              Aún no hay productos disponibles. Si ya los cargaste en la base de datos, revisa que estén
              con <code>activo = 1</code>.
            </p>
          )}
          {!error && productos.length > 0 && productosFiltrados.length === 0 && (
            <p className="text-center lb-mensaje">No encontramos productos que coincidan con "{busqueda}".</p>
          )}
          {!error &&
            productosFiltrados.map((producto) => (
              <TarjetaProducto
                key={producto.id_producto}
                producto={producto}
                deshabilitado={contarEnCarrito(carrito, producto.id_producto) >= producto.stock}
                onAgregar={() =>
                  agregar(carrito, producto.nombre, precioFinal(producto), producto.id_producto, producto.stock)
                }
              />
            ))}
        </div>
      </div>
    </div>
  )
}