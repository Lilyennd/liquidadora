import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiFetch, ordenesApi } from '../services/api'

const formatearPrecio = (valor) => Number(valor).toLocaleString('es-CL')

// Estados en los que el pago ya fue aprobado (solo ahí existe una boleta para enviar)
const ESTADOS_PAGADOS = ['Pagada', 'Enviado', 'Entregado']

export default function MostrarBoleta() {
  const navigate = useNavigate()

  const { id } = useParams()
  const [orden, setOrden] = useState(null)
  const [error, setError] = useState(id ? '' : 'No se indicó la orden.')
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(null)


  useEffect(() => {
    if (!id) return
    let vigente = true
    ordenesApi
      .obtener(id)
      .then((datos) => vigente && setOrden(datos))
      .catch((err) => vigente && setError(err.message))
    return () => {
      vigente = false
    }
  }, [id])

  const enviarPorCorreo = async () => {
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

  const pagada = orden && ESTADOS_PAGADOS.includes(orden.estado)

  return (
    <div className="background min-vh-100">
      <div className="container py-5">
        <div className="card shadow border-0 rounded-4 p-4">
          {error && <p className="text-danger">{error}</p>}
          {!error && !orden && <p>Cargando boleta...</p>}
          {orden && (
            <>
              <h3 className="fw-bold">Boleta N° {orden.numero_orden}</h3>
              <p className="mb-1"><b>Estado:</b> {orden.estado}</p>
              <p className="mb-1"><b>Fecha:</b> {new Date(orden.fecha_orden).toLocaleDateString('es-CL')}</p>
              <p className="mb-1"><b>Cliente:</b> {orden.nombre_cliente} {orden.apellidos_cliente} ({orden.correo_cliente})</p>
              <p><b>Dirección:</b> {orden.calle}{orden.departamento ? ', ' + orden.departamento : ''}, {orden.nombre_comuna}, {orden.nombre_region}</p>
              <div className="table-responsive">
                <table className="table">
                  <thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th>Subtotal</th></tr></thead>
                  <tbody>
                    {orden.detalle.map((d) => (
                      <tr key={d.id_producto}>
                        <td>{d.nombre_producto}</td>
                        <td>${formatearPrecio(d.precio_unitario)}</td>
                        <td>{d.cantidad}</td>
                        <td>${formatearPrecio(d.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {orden.descuento > 0 && <p className="text-end mb-1">Descuento: -${formatearPrecio(orden.descuento)}</p>}
              {orden.costo_envio > 0 && <p className="text-end mb-1">Envío: ${formatearPrecio(orden.costo_envio)}</p>}
              <h4 className="text-end">Total: ${formatearPrecio(orden.total)}</h4>
            </>
          )}

          {aviso && (
            <div className={`alert alert-${aviso.tipo} mt-3 mb-0 no-print`} role="alert">{aviso.texto}</div>
          )}

          <div className="d-flex flex-wrap gap-2 mt-3 no-print">
            <button className="btn btn-danger" onClick={() => window.print()}>Imprimir boleta</button>
            {pagada && (
              <button className="btn btn-success" onClick={enviarPorCorreo} disabled={enviando}>
                {enviando ? 'Enviando...' : 'Enviar boleta por correo'}
              </button>
            )}
            <button className="btn btn-outline-secondary" onClick={() => navigate(-1)}>Volver</button>
          </div>
        </div>
      </div>
    </div>
  )
}