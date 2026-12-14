import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { DatosCliente, formatearPrecio, TablaCompra } from './DatosCompra'
import { apiFetch } from '../services/api'
import { vaciar } from './productos'


export default function PagoCorrecto() {

  const { id } = useParams()

  const [orden, setOrden] = useState(null)
  const [estado, setEstado] = useState(id ? 'cargando' : 'sinId')
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(null)


  useEffect(() => {
    if (!id) return
    let vigente = true
    apiFetch('/api/ordenes/' + id)
      .then((respuesta) => {
        if (respuesta.status === 404) throw new Error('404')
        return respuesta.json()
      })
      .then((datos) => {
        if (!vigente) return
        setOrden(datos)
        setEstado('ok')
        // Pago aprobado por Webpay: ahora sí se vacía el carrito
        if (datos.estado === 'Pagada') {
          vaciar()
          sessionStorage.removeItem('checkoutError')
        }
      })
      .catch((err) => {
        console.log('Error al traer la orden:', err)
        if (vigente) setEstado(err.message === '404' ? 'noEncontrada' : 'error')
      })
    return () => { vigente = false }
  }, [id])

  const mensajes = {
    sinId: 'No se indicó el número de la orden.',
    noEncontrada: 'No encontramos la orden solicitada.',
    error: 'No se pudo cargar la boleta.',
  }

  if (estado === 'cargando') {
    return <div className="background min-vh-100 text-center pt-5">Cargando boleta...</div>
  }

  if (estado !== 'ok') {
    return (
      <div className="background min-vh-100">
        <div className="container py-5 text-center">
          <h2 className="mb-3"><span className="text-warning">⚠</span> Boleta no disponible</h2>
          <p>{mensajes[estado]}</p>
          <Link to="/productos" className="btn btn-lb-primary">Ir a productos</Link>
        </div>
      </div>
    )
  }

  if (orden.estado !== 'Pagada') return <Navigate to={'/pagoError/' + id} replace />

  const cliente = {
    nombre: orden.nombre_cliente,
    apellidos: orden.apellidos_cliente,
    correo: orden.correo_cliente,
    calle: orden.calle,
    departamento: orden.departamento,
    region: orden.nombre_region,
    comuna: orden.nombre_comuna,
    indicaciones: orden.indicaciones,
    entrega: orden.opcion_entrega,
  }

  const filas = orden.detalle.map((d) => ({
    nombre: d.nombre_producto,
    imagen: d.imagen_producto,
    precio: d.precio_unitario,
    cantidad: d.cantidad,
    subtotal: d.subtotal,
  }))

  // El backend envía el correo al cliente de la orden
  const enviarPorEmail = async () => {
    setEnviando(true)
    setAviso(null)
    try {
      const respuesta = await apiFetch('/api/ordenes/' + id + '/email', { method: 'POST' })
      const datos = await respuesta.json().catch(() => ({}))
      if (respuesta.ok) {
        setAviso({ tipo: 'success', texto: datos.mensaje || 'Boleta enviada por correo.' })
      } else {
        setAviso({ tipo: 'danger', texto: datos.error || 'No se pudo enviar la boleta.' })
      }
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="background min-vh-100 py-4">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="card shadow border-0 rounded-4">
              <div className="card-body p-4 p-md-5">
                <div className="text-end text-muted small">Código orden: ORDER{orden.id_orden}</div>
                <h3 className="fw-bold text-success mb-1">
                  ✔ Se ha realizado la compra. nro <span id="numeroOrden">#{orden.numero_orden}</span>
                </h3>
                <p className="text-muted mb-4">Gracias por comprar en Liquidadora Lorben. Este es el resumen de tu compra.</p>

                <DatosCliente cliente={cliente} />
                <TablaCompra filas={filas} />

                <div className="border rounded-3 p-3 text-center fw-bold fs-5 shadow-sm mb-4" id="totalPagado">
                  Total pagado: ${formatearPrecio(orden.total)}
                </div>

                {aviso && (
                  <div className={`alert alert-${aviso.tipo} no-print`} role="alert">{aviso.texto}</div>
                )}

                <div className="text-center no-print">
                  <button className="btn btn-danger me-2" id="btnImprimir" onClick={() => window.print()}>
                    Imprimir boleta en PDF
                  </button>
                  <button className="btn btn-success me-2" id="btnEmail" onClick={enviarPorEmail} disabled={enviando}>
                    {enviando ? 'Enviando...' : 'Enviar boleta por email'}
                  </button>
                  <Link to="/productos" className="btn btn-outline-dark">Seguir comprando</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}