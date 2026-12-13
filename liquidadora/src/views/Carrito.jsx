import { useNavigate } from 'react-router-dom'
import { Offcanvas } from 'bootstrap'

function Carrito({ carrito, onQuitar, onVaciar, onPagar }) {
  const navigate = useNavigate()
  const total = carrito.reduce((suma, p) => suma + p.precio, 0)

  const limpiarBloqueoScroll = () => {
    document.querySelectorAll('.offcanvas-backdrop, .modal-backdrop').forEach((el) => el.remove())
    document.body.classList.remove('modal-open', 'offcanvas-open')
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
    document.body.removeAttribute('data-bs-overflow')
    document.body.removeAttribute('data-bs-padding-right')
    document.documentElement.style.overflow = ''
  }

  const cerrarYEjecutar = (accion) => {
    const panel = document.getElementById('carritoLateral')

    if (!panel || !panel.classList.contains('show')) {
      limpiarBloqueoScroll()
      accion()
      return
    }

    let ejecutado = false
    const finalizar = () => {
      if (ejecutado) return
      ejecutado = true
      panel.removeEventListener('hidden.bs.offcanvas', finalizar)
      limpiarBloqueoScroll()
      accion()
    }

    panel.addEventListener('hidden.bs.offcanvas', finalizar, { once: true })

    
    const btnCerrar = panel.querySelector('[data-bs-dismiss="offcanvas"]')
    if (btnCerrar) {
      btnCerrar.click()
    } else {
      const instancia = Offcanvas.getInstance(panel) || new Offcanvas(panel)
      instancia.hide()
    }

  
    setTimeout(finalizar, 320)
  }

  const irARuta = (ruta) => {
    cerrarYEjecutar(() => navigate(ruta))
  }

  return (
    <div
      className="offcanvas offcanvas-end"
      tabIndex={-1}
      id="carritoLateral"
      aria-labelledby="carritoLabel"
    >
      <div className="offcanvas-header border-bottom">
        <h5 className="offcanvas-title fw-bold lb-carrito-titulo" id="carritoLabel">Tu Carrito 🛒</h5>
        <button
          type="button"
          className="btn-close"
          data-bs-dismiss="offcanvas"
          aria-label="Cerrar"
        ></button>
      </div>

      <div className="offcanvas-body d-flex flex-column">
        {carrito.length === 0 ? (
          <p className="text-muted text-center my-auto">El carrito está vacío.</p>
        ) : (
          <ul id="listaCarrito" className="list-group mb-3">
            {carrito.map((producto, index) => (
              <li key={index} className="list-group-item d-flex justify-content-between align-items-center">
                <div>
                  <strong>{producto.nombre}</strong>
                </div>
                <span>
                  ${producto.precio.toLocaleString('es-CL')}
                  <button
                    className="btn btn-sm btn-lb-outline ms-2"
                    onClick={() => onQuitar(index)}
                    title="Quitar producto"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto border-top pt-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="m-0">Total:</h5>
            <h4 className="m-0 fw-bold lb-total-carrito">
              $<span id="totalCarrito">{total.toLocaleString('es-CL')}</span>
            </h4>
          </div>

          <button
            id="btnVaciar"
            className="btn btn-lb-outline w-100 mb-2"
            onClick={onVaciar}
            disabled={carrito.length === 0}
          >
            Vaciar Carrito
          </button>

          <button
            className="btn btn-lb-primary w-100 mb-2 fw-bold"
            id="btnPagar"
            disabled={carrito.length === 0}
            onClick={() => cerrarYEjecutar(onPagar)}
          >
            Ir a Pagar
          </button>

          <button
            className="btn btn-lb-verde w-100 fw-semibold"
            id="btnDetalles"
            onClick={() => irARuta('/checkout')}
          >
            Detalles de la Compra
          </button>
        </div>
      </div>
    </div>
  )
}

export default Carrito