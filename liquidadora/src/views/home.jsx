import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { agregar, contarEnCarrito, precioFinal, TarjetaProducto, useCarrito } from './productos'
import { apiFetch } from '../services/api'

const BENEFICIOS = [
  { icono: '🚚', titulo: 'Despacho local', texto: 'Entregamos rápido en tu comuna o retiras en tienda.' },
  { icono: '🏷️', titulo: 'Precios de liquidación', texto: 'Productos de calidad a precios muy por debajo del normal.' },
  { icono: '📅', titulo: 'Vencimiento a la vista', texto: 'Cada producto indica su fecha de vencimiento.' },
  { icono: '💬', titulo: 'Atención cercana', texto: 'Respondemos tus consultas por WhatsApp y por el formulario.' },
]

const PASOS = [
  { titulo: 'Elige', texto: 'Recorre las categorías o busca lo que necesitas.' },
  { titulo: 'Agrega', texto: 'Suma productos al carrito sin salir de la página.' },
  { titulo: 'Paga', texto: 'Completa tus datos y confirma tu compra.' },
  { titulo: 'Recibe', texto: 'Te lo despachamos o lo retiras en la tienda.' },
]

const PREGUNTAS = [
  {
    pregunta: '¿Los productos tienen fecha de vencimiento cercana?',
    respuesta:
      'Trabajamos con liquidaciones, por eso algunos productos tienen vencimientos más próximos. La fecha aparece en el detalle de cada producto para que decidas con información.',
  },
  {
    pregunta: '¿Hacen despacho a domicilio?',
    respuesta:
      'Sí, hacemos despacho local. Al pagar eliges entre despacho a domicilio o retiro en tienda.',
  },
  {
    pregunta: '¿Dónde retiro mi compra y en qué horario?',
    respuesta:
      'Estamos en Froilán Lagos Sepúlveda 1384, La Florida (referencia: Panadería). Atendemos de lunes a viernes de 10:00 a 19:00 y los sábados de 10:00 a 15:00. Los domingos avisamos por WhatsApp.',
  },
  {
    pregunta: '¿Necesito una cuenta para comprar?',
    respuesta:
      'Sí. Con tu cuenta podemos emitir la boleta y guardar tu historial de compras y tu dirección de entrega.',
  },
  {
    pregunta: '¿Cómo hago una consulta?',
    respuesta:
      'Escríbenos desde la página de Contacto y te respondemos a la brevedad.',
  },
]

const ICONOS = [
  ['congelad', '🧊'], ['enlatad', '🥫'], ['conserva', '🥫'], ['despensa', '🍚'],
  ['dulce', '🍫'], ['snack', '🍫'], ['bebida', '🥤'], ['lacteo', '🧀'],
  ['queso', '🧀'], ['fiambre', '🥓'], ['embutido', '🥓'], ['huevo', '🥚'],
  ['limpieza', '🧼'], ['mascota', '🐾'],
]

const iconoDe = (nombre) => {
  const t = String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const hallado = ICONOS.find(([palabra]) => t.includes(palabra))
  return hallado ? hallado[1] : '🛒'
}

function Pregunta({ pregunta, respuesta }) {
  const [abierta, setAbierta] = useState(false)
  return (
    <div className="lb-home-faq mb-2">
      <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
        <span>{pregunta}</span>
        <span aria-hidden="true">{abierta ? '−' : '+'}</span>
      </button>
      {abierta && <div className="lb-home-resp">{respuesta}</div>}
    </div>
  )
}

export default function Home() {
  const carrito = useCarrito()
  const [ofertas, setOfertas] = useState([])
  const [categorias, setCategorias] = useState([])

  useEffect(() => {
    let vigente = true

    apiFetch('/api/productos/ofertas')
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => vigente && setOfertas(Array.isArray(lista) ? lista.slice(0, 4) : []))
      .catch((err) => console.log('Error al traer las ofertas:', err))

    apiFetch('/api/categorias')
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => vigente && setCategorias(Array.isArray(lista) ? lista : []))
      .catch((err) => console.log('Error al traer las categorías:', err))

    return () => {
      vigente = false
    }
  }, [])

  return (
    <main className="background">
      {/* Hero */}
      <section className="lb-home-hero">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="lb-eyebrow">Liquidadora Abarrotes Lorben</span>
              <h1 className="lb-home-titulo mt-2 mb-3">
                Tu almacén de confianza, <span>a precios de liquidación.</span>
              </h1>
              <p className="lb-home-lead mb-4">
                Productos esenciales para tu hogar: despensa, congelados, lácteos, bebidas, limpieza y más,
                con despacho local y atención cercana.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/productos" className="btn btn-lb-primary btn-lg px-4">Ver productos</Link>
                <Link to="/ofertas" className="btn btn-lb-outline btn-lg px-4">Ver ofertas</Link>
              </div>
            </div>
            <div className="col-lg-5 text-center">
              <img src="/img/logo-lb.jpeg" alt="Liquidadora LB" className="lb-home-logo" />
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="lb-home-seccion">
        <div className="container">
          <div className="row g-3">
            {BENEFICIOS.map((b) => (
              <div className="col-6 col-lg-3" key={b.titulo}>
                <div className="lb-home-beneficio">
                  <div className="lb-home-icono" aria-hidden="true">{b.icono}</div>
                  <h3>{b.titulo}</h3>
                  <p>{b.texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categorías */}
      {categorias.length > 0 && (
        <section className="lb-home-seccion">
          <div className="container">
            <div className="text-center mb-4">
              <span className="lb-eyebrow">Catálogo</span>
              <h2 className="lb-home-h2">Compra por categoría</h2>
            </div>
            <div className="row g-3 justify-content-center">
              {categorias.map((c) => (
                <div className="col-6 col-md-4 col-lg-3" key={c.id_categoria}>
                  <Link to={`/categorias/${c.id_categoria}`} className="text-decoration-none">
                    <div className="card h-100 text-center lb-cat-card">
                      <div className="card-body p-3">
                        <div style={{ fontSize: '2rem' }} aria-hidden="true">{iconoDe(c.nombre_categoria)}</div>
                        <h6 className="card-title mb-0 mt-2">{c.nombre_categoria}</h6>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Ofertas */}
      {ofertas.length > 0 && (
        <section className="lb-home-seccion">
          <div className="container">
            <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
              <div>
                <span className="lb-eyebrow">Liquidación</span>
                <h2 className="lb-home-h2">Ofertas destacadas</h2>
              </div>
              <Link to="/ofertas" className="btn btn-lb-outline btn-sm">Ver todas →</Link>
            </div>
            <div className="row g-4">
              {ofertas.map((producto) => (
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
        </section>
      )}

      {/* Cómo comprar */}
      <section className="lb-home-seccion">
        <div className="container">
          <div className="text-center mb-4">
            <span className="lb-eyebrow">Así de simple</span>
            <h2 className="lb-home-h2">Cómo comprar</h2>
          </div>
          <div className="row g-3">
            {PASOS.map((p, i) => (
              <div className="col-6 col-lg-3" key={p.titulo}>
                <div className="lb-home-paso">
                  <div className="lb-home-num">{i + 1}</div>
                  <h3 className="h6 fw-bold" style={{ color: 'var(--lb-green-dark)' }}>{p.titulo}</h3>
                  <p className="small mb-0 text-muted">{p.texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="lb-home-seccion">
        <div className="container" style={{ maxWidth: 780 }}>
          <div className="text-center mb-4">
            <span className="lb-eyebrow">Dudas</span>
            <h2 className="lb-home-h2">Preguntas frecuentes</h2>
          </div>
          {PREGUNTAS.map((p) => (
            <Pregunta key={p.pregunta} {...p} />
          ))}
        </div>
      </section>

      {/* Llamado final */}
      <section className="container pb-5">
        <div className="lb-cta-banner lb-cta-flex">
          <img src="/img/logo-lb.jpeg" alt="Liquidadora LB" className="lb-cta-logo" />
          <div className="lb-cta-texto">
            <span className="lb-eyebrow">¿Necesitas abastecer tu hogar?</span>
            <h2>Estamos listos para atenderte.</h2>
          </div>
          <Link to="/productos" className="btn btn-lb-primary lb-cta-btn">
            Ver productos <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  )
}