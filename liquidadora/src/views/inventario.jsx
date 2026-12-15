import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch, productosApi } from '../services/api'
import { ImagenProducto, filtrarProductos, precioAntes, precioFinal } from './productos'
import { esAdmin, useUsuario } from '../services/sesion'

const formatearPrecio = (valor) => Number(valor).toLocaleString('es-CL')

export function TarjetaInventario({ producto, admin, onEliminar }) {
  const antes = precioAntes(producto)
  const final = precioFinal(producto)
  const descuento = antes ? Math.round((1 - final / antes) * 100) : 0
  const pocoStock = Number(producto.stock) <= Number(producto.stock_critico || 0)

  return (
    <div className="col-12 col-sm-6 col-lg-3">
      <article className="card h-100 lb-producto">
        <div className="lb-producto-img">
          {descuento > 0 && <span className="lb-producto-badge">-{descuento}%</span>}
          <ImagenProducto producto={producto} />
        </div>
        <div className="card-body d-flex flex-column">
          {producto.nombre_categoria && <small className="lb-producto-cat">{producto.nombre_categoria}</small>}
          <h5 className="card-title lb-producto-nombre">{producto.nombre}</h5>
          <p className="card-text lb-producto-desc mb-1">Código: {producto.codigo_producto}</p>
          <p className={'card-text mb-2 ' + (pocoStock ? 'lb-poco-stock' : 'lb-producto-desc')}>
            Stock: {producto.stock}{pocoStock ? ' (crítico)' : ''}
          </p>

          <div className="lb-producto-precio">
            <span className="lb-precio-final">${formatearPrecio(final)}</span>
            {antes && <span className="lb-precio-antes">${formatearPrecio(antes)}</span>}
          </div>

          <div className="mt-auto d-flex gap-2">
            {admin ? (
              <>
                <Link to={`/modificarProducto/${producto.id_producto}`} className="btn btn-outline-dark flex-fill">
                  Modificar
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => onEliminar(producto.id_producto, producto.nombre)}
                >
                  Eliminar
                </button>
              </>
            ) : (
              <Link to={`/producto/${producto.id_producto}`} className="btn btn-lb-primary w-100">
                Ver detalle
              </Link>
            )}
          </div>
        </div>
      </article>
    </div>
  )
}

export default function Inventario() {
  const usuario = useUsuario()
  const admin = esAdmin(usuario)
  const [productos, setProductos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState(false)

  const cargar = () => {
    apiFetch('/api/productos')
      .then((respuesta) => respuesta.json())
      .then((datos) => setProductos(Array.isArray(datos) ? datos : []))
      .catch((err) => {
        console.log('Error al traer los productos:', err)
        setError(true)
      })
  }

  useEffect(() => {
    cargar()
  }, [])

  const handleEliminar = async (id, nombre) => {
    if (!window.confirm(`¿Estás seguro de desactivar el producto "${nombre}"?`)) return
    try {
      await productosApi.eliminar(id)
      alert('Producto eliminado correctamente.')
      cargar()
    } catch (err) {
      alert(err.message || 'Error al eliminar el producto.')
    }
  }

  const productosFiltrados = filtrarProductos(productos, busqueda)

  return (
    <main className="background min-vh-100">
      <div className="container py-5">
        <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
          <div>
            <span className="lb-eyebrow">Gestión</span>
            <h1 className="herotitulo mb-0">Inventario de productos</h1>
          </div>
          {admin && (
            <Link to="/nuevoProducto" className="btn btn-lb-primary">
              Agregar nuevo producto
            </Link>
          )}
        </div>

        <div className="row justify-content-center mb-5">
          <div className="col-12 col-md-8 col-lg-6">
            <div className="input-group">
              <input
                type="search"
                id="buscadorInventario"
                className="form-control"
                aria-label="Buscar productos"
                placeholder="Buscar producto por nombre o descripción..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              {busqueda && (
                <button type="button" className="btn btn-outline-dark" onClick={() => setBusqueda('')}>
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="row g-4" id="listaProductos">
          {error && <p className="text-center text-danger">No se pudieron cargar los productos.</p>}
          {!error && productos.length > 0 && productosFiltrados.length === 0 && (
            <p className="text-center lb-mensaje">
              No se encontraron productos en inventario para "{busqueda}".
            </p>
          )}
          {!error &&
            productosFiltrados.map((producto) => (
              <TarjetaInventario
                key={producto.id_producto}
                producto={producto}
                admin={admin}
                onEliminar={handleEliminar}
              />
            ))}
        </div>
      </div>
      <br />
    </main>
  )
}