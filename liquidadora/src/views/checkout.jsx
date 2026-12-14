import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCarrito } from './productos'
import { formatearPrecio, TablaCompra } from './DatosCompra'
import { apiFetch } from '../services/api'
import { esVendedor, useUsuario } from '../services/sesion'

export function agruparCarrito(carrito) {
  const agrupados = {}
  carrito.forEach((p) => {
    if (!agrupados[p.id_producto]) {
      agrupados[p.id_producto] = {
        id_producto: p.id_producto,
        nombre: p.nombre,
        precio: Number(p.precio),
        cantidad: 0,
      }
    }
    agrupados[p.id_producto].cantidad++
  })
  return Object.values(agrupados)
}

// Webpay exige enviar el token por POST a la URL que entrega Transbank
function irAWebpay(url, token) {
  const formulario = document.createElement('form')
  formulario.method = 'POST'
  formulario.action = url
  const campo = document.createElement('input')
  campo.type = 'hidden'
  campo.name = 'token_ws'
  campo.value = token
  formulario.appendChild(campo)
  document.body.appendChild(formulario)
  formulario.submit()
}

export default function Checkout() {
  const navigate = useNavigate()
  const carrito = useCarrito()
  const usuario = useUsuario()

  const [form, setForm] = useState({
    nombre: usuario?.nombre || '',
    apellidos: usuario?.apellidos || '',
    correo: usuario?.correo || '',
    calle: '',
    departamento: '',
    indicaciones: '',
    entrega: 'Despacho',
  })
  const [idRegion, setIdRegion] = useState('')
  const [idComuna, setIdComuna] = useState('')
  const [regiones, setRegiones] = useState([])
  const [comunas, setComunas] = useState([])
  const [imagenes, setImagenes] = useState({})
  const [validado, setValidado] = useState(false)
  const [procesando, setProcesando] = useState(false)

  const items = agruparCarrito(carrito)
  const total = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  useEffect(() => {
    apiFetch('/api/regiones')
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => setRegiones(Array.isArray(lista) ? lista : []))
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => setRegiones(Array.isArray(lista) ? lista : []))
      .catch((err) => console.error('Error cargando regiones:', err))

    apiFetch('/api/productos')
      .then((r) => r.json())
      .then((productos) => {
        const mapa = {}
        productos.forEach((p) => { mapa[p.id_producto] = p.imagen_principal })
        setImagenes(mapa)
      })
      .catch((err) => console.log('No se pudieron traer las imágenes:', err))
  }, [])

  useEffect(() => {
    if (!idRegion) return
    let vigente = true
    apiFetch('/api/comunas?id_region=' + idRegion)
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => { if (vigente) setComunas(Array.isArray(lista) ? lista : []) })
    apiFetch('/api/comunas?id_region=' + idRegion)
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => { if (vigente) setComunas(Array.isArray(lista) ? lista : []) })
      .catch((err) => console.error('Error cargando comunas:', err))
    return () => { vigente = false }
  }, [idRegion])

  const idUsuario = usuario?.id_usuario
  useEffect(() => {
    if (!idUsuario) return
    apiFetch('/api/usuarios/' + idUsuario)
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => {
        if (!u) return
        setForm((anterior) => ({
          ...anterior,
          nombre: u.nombre || anterior.nombre,
          apellidos: u.apellidos || anterior.apellidos,
          correo: u.correo || anterior.correo,
          calle: u.direccion || anterior.calle,
        }))
        if (u.id_region) setIdRegion(String(u.id_region))
        if (u.id_comuna) setIdComuna(String(u.id_comuna))
      })
      .catch((err) => console.log('No se pudo traer la dirección del usuario:', err))
  }, [idUsuario])

  const cambiarRegion = (e) => {
    setIdRegion(e.target.value)
    setIdComuna('')
    setComunas([])
  }

  const pagar = async (e) => {
    e.preventDefault()

    if (!usuario) {
      alert('Debes iniciar sesión para realizar tu compra.')
      navigate('/login')
      return
    }
    if (esVendedor(usuario)) return

    if (!e.currentTarget.checkValidity()) {
      setValidado(true)
      return
    }

    const nombreRegion = regiones.find((r) => String(r.id_region) === idRegion)?.nombre_region || ''
    const nombreComuna = comunas.find((c) => String(c.id_comuna) === idComuna)?.nombre_comuna || ''

    const datos = {
      nombre: form.nombre.trim(),
      apellidos: form.apellidos.trim(),
      correo: form.correo.trim(),
      calle: form.calle.trim(),
      departamento: form.departamento.trim(),
      id_region: Number(idRegion),
      id_comuna: Number(idComuna),
      indicaciones: form.indicaciones.trim(),
      opcion_entrega: form.entrega,
      items: items.map((i) => ({ id_producto: i.id_producto, cantidad: i.cantidad })),
    }

    const respaldo = {
      mensaje: '',
      total,
      items,
      datos: { ...datos, nombre_region: nombreRegion, nombre_comuna: nombreComuna },
    }
    const irAError = (mensaje, idOrden) => {
      respaldo.mensaje = mensaje
      sessionStorage.setItem('checkoutError', JSON.stringify(respaldo))
      navigate(idOrden ? '/pagoError/' + idOrden : '/pagoError')
    }

    setProcesando(true)
    try {
      // 1) Se crea la orden en estado Pendiente (el total lo calcula el backend)
      const resOrden = await apiFetch('/api/ordenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      })
      const orden = await resOrden.json()
      if (!resOrden.ok) {
        irAError(orden.error || 'No se pudo crear la orden.')
        return
      }

      // 2) Se pide a Transbank el token y la URL del formulario de pago
      const resPago = await apiFetch('/api/webpay/crear?id_orden=' + orden.id_orden, { method: 'POST' })
      const pago = await resPago.json()
      if (!resPago.ok) {
        await apiFetch('/api/ordenes/' + orden.id_orden, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ estado: 'Pago fallido' }),
        })
        irAError(pago.error || 'No se pudo iniciar el pago con Webpay.', orden.id_orden)
        return
      }

      // 3) Se guarda el respaldo y se envía al cliente a Webpay.
      //    El carrito se vacía recién cuando el pago resulta aprobado (PagoCorrecto).
      respaldo.mensaje = 'El pago fue anulado o rechazado por la entidad bancaria.'
      sessionStorage.setItem('checkoutError', JSON.stringify(respaldo))
      irAWebpay(pago.url, pago.token)
    } catch (err) {
      console.log('Error en el pago:', err)
      irAError('No se pudo conectar con el servidor.')
    } finally {
      setProcesando(false)
    }
  }


  if (esVendedor(usuario)) {
    return (
      <div className="background min-vh-100 py-5">
        <div className="container text-center py-5 lb-estado">
          <h2 className="mb-3">Tu perfil de vendedor no puede realizar compras</h2>
          <p className="mb-4">Solo los clientes pueden emitir órdenes de compra.</p>
          <Link to="/inventario" className="btn btn-lb-primary px-4">Ir a inventario</Link>
        </div>
      </div>
    )
  }


  if (!usuario) {
    return (
      <div className="background min-vh-100 py-5">
        <div className="container text-center py-5 lb-estado">
          <h2 className="mb-3">Inicia sesión para realizar tu compra</h2>
          <p className="mb-4">Para emitir tu boleta y gestionar el despacho necesitas tener una cuenta activa.</p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/login" className="btn btn-lb-primary px-4">Iniciar sesión</Link>
            <Link to="/registroUsuario" className="btn btn-lb-outline px-4">Registrarse</Link>
          </div>
        </div>
      </div>
    )
  }

  if (carrito.length === 0) {
    return (
      <div className="background min-vh-100 py-5">
        <div className="container text-center py-5 lb-estado">
          <h2 className="mb-3">Tu carrito está vacío</h2>
          <Link to="/productos" className="btn btn-lb-primary px-4">Ver productos</Link>
        </div>
      </div>
    )
  }

  const filas = items.map((i) => ({
    nombre: i.nombre,
    imagen: imagenes[i.id_producto],
    precio: i.precio,
    cantidad: i.cantidad,
    subtotal: i.precio * i.cantidad,
  }))

  return (
    <div className="background min-vh-100 py-4">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="card shadow border-0 rounded-4">
              <div className="card-body p-4 p-md-5">

                {/* Tabla de Productos */}
                <h5 className="fw-bold mb-3">Artículos seleccionados en tu Carrito</h5>
                <TablaCompra filas={filas} />

                {/* Formulario de Checkout */}
                <form id="formCheckout" noValidate className={validado ? 'was-validated' : ''} onSubmit={pagar}>
                  <h5 className="fw-bold mt-4">Información del cliente</h5>
                  <p className="text-muted small mb-3">Completa tus datos personales para la emisión de la boleta</p>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="nombre" className="form-label">Nombre <span className="text-danger">*</span></label>
                      <input type="text" className="form-control" id="nombre" name="nombre" maxLength="50"
                        value={form.nombre} onChange={cambiar} required />
                      <div className="invalid-feedback">Ingresa tu nombre.</div>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="apellidos" className="form-label">Apellidos <span className="text-danger">*</span></label>
                      <input type="text" className="form-control" id="apellidos" name="apellidos" maxLength="100"
                        value={form.apellidos} onChange={cambiar} required />
                      <div className="invalid-feedback">Ingresa tus apellidos.</div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label htmlFor="correo" className="form-label">Correo electrónico <span className="text-danger">*</span></label>
                    <input type="email" className="form-control" id="correo" name="correo" maxLength="100"
                      placeholder="nombre@dominio.cl" value={form.correo} onChange={cambiar} required />
                    <div className="invalid-feedback">Ingresa un correo válido.</div>
                  </div>

                  <h5 className="fw-bold">Dirección de entrega de los productos</h5>
                  <p className="text-muted small mb-3">Ingresa la dirección detallada para el envío</p>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="calle" className="form-label">Calle y Número <span className="text-danger">*</span></label>
                      <input type="text" className="form-control" id="calle" name="calle" maxLength="150"
                        value={form.calle} onChange={cambiar} required />
                      <div className="invalid-feedback">Ingresa la calle.</div>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="departamento" className="form-label">Departamento / Casa (opcional)</label>
                      <input type="text" className="form-control" id="departamento" name="departamento" maxLength="30"
                        placeholder="Ej: Depto 603" value={form.departamento} onChange={cambiar} />
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="region" className="form-label">Región <span className="text-danger">*</span></label>
                      <select className="form-select" id="region" value={idRegion} onChange={cambiarRegion} required>
                        <option value="">Seleccionar región</option>
                        {regiones.map((r) => (
                          <option key={r.id_region} value={r.id_region}>{r.nombre_region}</option>
                        ))}
                      </select>
                      <div className="invalid-feedback">Selecciona una región.</div>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="comuna" className="form-label">Comuna <span className="text-danger">*</span></label>
                      <select className="form-select" id="comuna" value={idComuna} disabled={!idRegion}
                        onChange={(e) => setIdComuna(e.target.value)} required>
                        <option value="">Seleccionar comuna</option>
                        {comunas.map((c) => (
                          <option key={c.id_comuna} value={c.id_comuna}>{c.nombre_comuna}</option>
                        ))}
                      </select>
                      <div className="invalid-feedback">Selecciona una comuna.</div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="indicaciones" className="form-label">Indicaciones para la entrega (opcional)</label>
                    <textarea className="form-control" id="indicaciones" name="indicaciones" rows="2" maxLength="255"
                      placeholder="Ej: Entre calles, depto con portón negro, no tiene timbre."
                      value={form.indicaciones} onChange={cambiar} />
                  </div>

                  <div className="mb-4">
                    <label className="form-label d-block fw-semibold">Opción de entrega</label>
                    <div className="form-check form-check-inline">
                      <input className="form-check-input" type="radio" name="entrega" id="entregaDespacho"
                        value="Despacho" checked={form.entrega === 'Despacho'} onChange={cambiar} />
                      <label className="form-check-label" htmlFor="entregaDespacho">Despacho a domicilio</label>
                    </div>
                    <div className="form-check form-check-inline">
                      <input className="form-check-input" type="radio" name="entrega" id="entregaRetiro"
                        value="Retiro en tienda" checked={form.entrega === 'Retiro en tienda'} onChange={cambiar} />
                      <label className="form-check-label" htmlFor="entregaRetiro">Retiro en tienda</label>
                    </div>
                  </div>

                  <div className="text-end pt-3 border-top">
                    <button type="submit" className="btn btn-lb-primary btn-lg px-4 fw-bold" id="btnPagarAhora" disabled={procesando}>
                      {procesando ? 'Redirigiendo a Webpay...' : 'Pagar con Webpay $' + formatearPrecio(total)}
                    </button>
                  </div>
                </form>

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}