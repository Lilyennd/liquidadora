import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../services/api'
import CamposProducto, { armarProducto, useCatalogosProducto, validarProducto } from './CamposProducto'

const productoVacio = {
  codigo_producto: '', nombre: '', descripcion: '', precio: '', precio_original: '',
  en_oferta: false, id_categoria: '', stock: '', stock_critico: '', fecha_vencimiento: '',
  imagen_principal: '',
}

export default function ModificarProducto() {
  const navigate = useNavigate()
  const { id: idInicial } = useParams()
  const { categorias } = useCatalogosProducto()
  const [listaProductos, setListaProductos] = useState([])
  const [idSeleccionado, setIdSeleccionado] = useState('')
  const [datos, setDatos] = useState(productoVacio)
  const [guardando, setGuardando] = useState(false)

  const seleccionar = (id, lista) => {
    setIdSeleccionado(id)

    const elegido = lista.find((p) => String(p.id_producto) === String(id))
    if (elegido) {
      setDatos({
        codigo_producto: elegido.codigo_producto || '',
        nombre: elegido.nombre || '',
        descripcion: elegido.descripcion || '',
        precio: elegido.precio ?? '',
        precio_original: elegido.precio_original ?? '',
        en_oferta: !!elegido.en_oferta,
        id_categoria: elegido.id_categoria ?? '',
        stock: elegido.stock ?? '',
        stock_critico: elegido.stock_critico ?? 0,
        fecha_vencimiento: elegido.fecha_vencimiento || '',
        imagen_principal: elegido.imagen_principal || '',
      })
    }
  }

  useEffect(() => {
    let vigente = true
    apiFetch('/api/productos')
      .then((respuesta) => respuesta.json())
      .then((lista) => {
        if (!vigente) return
        const productos = Array.isArray(lista) ? lista : []
        setListaProductos(productos)
        if (idInicial) seleccionar(idInicial, productos)
      })
      .catch(() => {
        if (vigente) alert('Error al cargar los productos desde la base de datos.')
      })
    return () => {
      vigente = false
    }
  }, [idInicial])

  const handleChange = (e) => {
    const { id, value } = e.target
    setDatos((prev) => ({ ...prev, [id]: value }))
  }

  const handleSeleccion = (e) => seleccionar(e.target.value, listaProductos)

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    if (idSeleccionado === '') {
      alert('Por favor, selecciona un producto primero.')
      return
    }

    const problema = validarProducto(datos)
    if (problema) {
      alert(problema)
      return
    }

    setGuardando(true)
    try {
      const respuesta = await apiFetch('/api/productos/' + idSeleccionado, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(armarProducto(datos)),
      })

      if (respuesta.ok) {
        alert('El producto se actualizó correctamente')
        navigate('/inventario')
      } else {
        const datosError = await respuesta.json().catch(() => ({}))
        alert('No se pudo guardar: ' + (datosError.error || 'Problema en el servidor'))
      }
    } catch {
      alert('Error de conexión con el servidor.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="background min-vh-100">
      <div className="container">
        <div className="row justify-content-center py-5">
          <div className="col-md-9 col-lg-7">
            <div className="card shadow border-0 rounded-4">
              <div className="card-body p-4 p-md-5">
                <h3 className="card-title text-center mb-4 fw-bold">Modificar Producto</h3>
                <form id="formProducto" noValidate onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label htmlFor="select_producto" className="form-label">Seleccionar Producto a Modificar</label>
                    <select className="form-select bg-light fw-bold" id="select_producto" required
                      value={idSeleccionado} onChange={handleSeleccion}>
                      <option value="" disabled>Selecciona un producto...</option>
                      {listaProductos.map((p) => (
                        <option key={p.id_producto} value={p.id_producto}>
                          {p.codigo_producto + ' - ' + p.nombre}
                        </option>
                      ))}
                    </select>
                    <div className="form-text">Elige el producto que deseas actualizar.</div>
                  </div>

                  <CamposProducto datos={datos} onChange={handleChange} categorias={categorias} />

                  <div className="d-flex gap-2 mt-3">
                    <button type="submit" className="btn btn-dark flex-fill py-2" disabled={guardando}>
                      {guardando ? 'Guardando...' : 'Modificar Producto'}
                    </button>
                    <Link to="/inventario" className="btn btn-outline-secondary flex-fill py-2 text-center">Cancelar</Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      <br />
    </div>
  )
}