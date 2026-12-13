import { useEffect, useState } from 'react'
import { agregar, contarEnCarrito, precioFinal, TarjetaProducto, useCarrito } from './productos'
import { apiFetch } from '../services/api'


export default function Ofertas() {
  const carrito = useCarrito()
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    apiFetch('/api/productos/ofertas')
      .then((respuesta) => respuesta.json())
      .then((datos) => setProductos(Array.isArray(datos) ? datos : []))
      .catch((err) => {
        console.log('Error al traer las ofertas:', err)
        setError(true)
      })
      .finally(() => setCargando(false))
  }, [])

  return (
    <main className="background min-vh-100">
      <div className="container py-5">
        <div className="text-center mb-5">
          <span className="lb-eyebrow">Liquidación</span>
          <h1 className="herotitulo mb-2">Ofertas</h1>
          <p className="lb-subtitulo">Aprovecha nuestros productos con precio especial.</p>
        </div>

        <div className="row g-4" id="listaOfertas">
          {error && <p className="text-danger">No se pudieron cargar las ofertas.</p>}
          {!error && !cargando && productos.length === 0 && (
            <p className="text-center lb-mensaje">Por ahora no hay productos en oferta.</p>
          )}
          {!error &&
            productos.map((producto) => (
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
      <br />
    </main>
  )
}
