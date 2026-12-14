import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'
import CamposProducto, { armarProducto, useCatalogosProducto, validarProducto } from './CamposProducto'

const productoVacio = {
  codigo_producto: '', nombre: '', descripcion: '', precio: '', precio_original: '',
  en_oferta: false, id_categoria: '', stock: '', stock_critico: '', fecha_vencimiento: '',
  imagen_principal: '',
}

export default function NuevoProducto() {
  const navigate = useNavigate()
  const { categorias } = useCatalogosProducto()
  const [datos, setDatos] = useState(productoVacio)
  const [guardando, setGuardando] = useState(false)

  const handleChange = (e) => {
    const { id, value } = e.target
    setDatos((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    const problema = validarProducto(datos)
    if (problema) {
      alert(problema)
      return
    }

    setGuardando(true)
    try {
      const respuesta = await apiFetch('/api/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(armarProducto(datos)),
      })

      if (respuesta.ok) {
        alert('¡Producto creado con éxito!')
        navigate('/inventario')
      } else {
        const datosError = await respuesta.json().catch(() => ({}))
        alert('Error al crear: ' + (datosError.error || 'Problema en el servidor'))
      }
    } catch {
      alert('Error de red: No se pudo conectar con el servidor.')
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
                <h3 className="card-title text-center mb-4 fw-bold">Nuevo Producto</h3>
                <form id="formProducto" noValidate onSubmit={handleSubmit}>
                  <CamposProducto datos={datos} onChange={handleChange} categorias={categorias} />

                  <div className="d-flex gap-2 mt-3">
                    <button type="submit" className="btn btn-dark flex-fill py-2" disabled={guardando}>
                      {guardando ? 'Guardando...' : 'Guardar producto'}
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