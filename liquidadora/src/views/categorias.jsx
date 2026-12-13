import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { agregar, contarEnCarrito, precioFinal, TarjetaProducto, useCarrito } from './productos'
import { apiFetch } from '../services/api'

export function TarjetaCategoria({ categoria, imagen, activa }) {
  return (
    <div className="col-6 col-md-4 col-lg-3">
      <Link to={`/categorias/${categoria.id_categoria}`} className="text-decoration-none">
        <div className={`card h-100 text-center lb-cat-card ${activa ? 'lb-cat-activa' : ''}`}>
          <div className="card-body p-2">
            <h6 className="card-title mb-0">{categoria.nombre_categoria}</h6>
          </div>
        </div>
      </Link>
    </div>
  )
}

export default function Categorias() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const idSeleccionada = id || params.get('id')
  const carrito = useCarrito()

  const [categorias, setCategorias] = useState([])
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    Promise.all([
      apiFetch('/api/categorias').then((r) => r.json()),
      apiFetch('/api/productos').then((r) => r.json()),
    ])
      .then(([listaCategorias, listaProductos]) => {
        setCategorias(Array.isArray(listaCategorias) ? listaCategorias : [])
        setProductos(Array.isArray(listaProductos) ? listaProductos : [])
      })
      .catch((err) => {
        console.log('Error al traer categorías:', err)
        setError(true)
      })
      .finally(() => setCargando(false))
  }, [])

  const imagenDeCategoria = (idCategoria) => {
    const primero = productos.find(
      (p) => String(p.id_categoria) === String(idCategoria) && p.imagen_principal
    )
    return primero ? primero.imagen_principal : ''
  }

  const categoriasAMostrar = idSeleccionada
    ? categorias.filter((c) => String(c.id_categoria) === String(idSeleccionada))
    : categorias

  return (
    <main className="background min-vh-100">
      <div className="container py-5">
        <div className="text-center mb-5">
          <span className="lb-eyebrow">Catálogo</span>
          <h1 className="herotitulo mb-2">Categorías</h1>
          <p className="lb-subtitulo">Encuentra lo que necesitas por tipo de producto.</p>
        </div>

        <div className="row g-3 justify-content-center" id="listaCategorias">
          {categorias.map((categoria) => (
            <TarjetaCategoria
              key={categoria.id_categoria}
              categoria={categoria}
              imagen={imagenDeCategoria(categoria.id_categoria)}
              activa={String(categoria.id_categoria) === String(idSeleccionada)}
            />
          ))}
        </div>

        {idSeleccionada && (
          <div className="text-center mt-3">
            <Link to="/categorias" className="btn btn-outline-dark btn-sm">Ver todas las categorías</Link>
          </div>
        )}

        <div id="productosCategorias">
          {error && <p className="text-danger mt-4">No se pudieron cargar las categorías.</p>}
          {!error && !cargando && idSeleccionada && categoriasAMostrar.length === 0 && (
            <p className="text-center lb-mensaje mt-4">La categoría no existe.</p>
          )}

          {!error &&
            categoriasAMostrar.map((categoria) => {
              const deEstaCategoria = productos.filter(
                (p) => String(p.id_categoria) === String(categoria.id_categoria)
              )
              return (
                <div key={categoria.id_categoria}>
                  <h2 className="lb-categoria-titulo">{categoria.nombre_categoria}</h2>
                  <div className="row g-4">
                    {deEstaCategoria.length === 0 && (
                      <p className="lb-mensaje">No hay productos en esta categoría.</p>
                    )}
                    {deEstaCategoria.map((producto) => (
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
              )
            })}
        </div>
      </div>
      <br />
    </main>
  )
}