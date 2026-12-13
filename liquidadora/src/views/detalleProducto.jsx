import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { agregar, precioAntes, precioFinal, useCarrito } from './productos'
import { apiFetch, urlImagen } from '../services/api'
import { esStaff, useUsuario } from '../services/sesion'

const formatearPrecio = (valor) => Number(valor).toLocaleString('es-CL')
const rutaImagenProducto = (img) => urlImagen(img, 'productos')

export default function DetalleProducto() {

  const { id: idProducto } = useParams()
  const carrito = useCarrito()
  const usuario = useUsuario()
  const staff = esStaff(usuario)

  const [producto, setProducto] = useState(null)
  const [error, setError] = useState(false)


  useEffect(() => {
    if (!idProducto) return

    let vigente = true
    setProducto(null)
    setError(false)

    apiFetch('/api/productos/' + idProducto)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error('Producto no encontrado (' + respuesta.status + ')')
        return respuesta.json()
      })
      .then((datos) => {
        if (vigente) setProducto(datos)
      })
      .catch((err) => {
        console.log('Error al traer el producto:', err)
        if (vigente) setError(true)
      })

    return () => {
      vigente = false
    }
  }, [idProducto])


  let nombre = 'Cargando...'
  if (!idProducto) nombre = 'Producto no encontrado'
  else if (error) nombre = 'Error al cargar el producto'
  else if (producto) nombre = producto.nombre

  const p = producto || {}
  const hayStock = producto && producto.stock > 0
  const antes = producto ? precioAntes(p) : null
  const descuento = antes ? Math.round((1 - precioFinal(p) / antes) * 100) : 0
  const [sinFoto, setSinFoto] = useState(false)
  const fechaVenc = p.fecha_vencimiento ? new Date(p.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CL') : null

  return (
    <div className="background min-vh-100">
      <div className="container py-5">
        <Link to={staff ? '/inventario' : '/productos'} className="lb-volver">
          ← Volver a productos
        </Link>
        <div className="row g-5 mt-0">
          <div className="col-12 col-md-6">
            {producto &&
              (!p.imagen_principal || sinFoto ? (
                <div className="lb-sin-imagen lb-detalle-img">Sin imagen</div>
              ) : (
                <img
                  id="detImagen"
                  src={rutaImagenProducto(p.imagen_principal)}
                  alt={p.nombre}
                  onError={() => setSinFoto(true)}
                  className="lb-detalle-img"
                  style={{ objectFit: 'contain', background: '#fff' }}
                />
              ))}
          </div>
          <div className="col-12 col-md-6">
            {p.nombre_categoria && <span className="lb-eyebrow">{p.nombre_categoria}</span>}
            <h1 id="detNombre" className="lb-detalle-titulo">{nombre}</h1>
            <div className="lb-producto-precio" id="detPrecio">
              <span className="lb-precio-final lb-precio-grande">{producto ? '$' + formatearPrecio(precioFinal(p)) : ''}</span>
              {antes && <span className="lb-precio-antes">${formatearPrecio(antes)}</span>}
              {descuento > 0 && <span className="lb-producto-badge lb-badge-inline">-{descuento}%</span>}
            </div>
            <p id="detDescripcion" className="lb-detalle-desc">{p.descripcion || ''}</p>
            {producto && (
              <ul className="list-group list-group-flush mb-4 lb-detalle-lista">
                {p.codigo_producto && (
                  <li className="list-group-item"><strong>Código:</strong> {p.codigo_producto}</li>
                )}
                {fechaVenc && (
                  <li className="list-group-item"><strong>Vence:</strong> {fechaVenc}</li>
                )}
                <li className="list-group-item">
                  <strong>Disponibilidad:</strong>{' '}
                  <span id="detStock">{hayStock ? `${p.stock} unidades` : 'Sin stock'}</span>
                </li>
              </ul>
            )}

            {!staff && (
              <button
                className="btn btn-lb-primary btn-lg"
                id="btnAgregarDetalle"
                disabled={producto ? !hayStock : false}
                onClick={() => {
                  if (hayStock) agregar(carrito, p.nombre, precioFinal(p), p.id_producto, p.stock)
                }}
              >
                {producto && !hayStock ? 'Sin stock' : 'Agregar al carrito'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
