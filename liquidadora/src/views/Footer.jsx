import { NavLink } from 'react-router-dom'
import { esStaff, useUsuario } from '../services/sesion'

const enlaces = [
  { to: '/home', texto: 'Inicio' },
  { to: '/registroUsuario', texto: 'Registro Usuario' },
  { to: '/login', texto: 'Iniciar Sesión' },
  { to: '/productos', texto: 'Productos' },
  { to: '/contacto', texto: 'Contacto' },
  { to: '/nosotros', texto: 'Nosotros' },
  { to: '/blogs', texto: 'Blogs' },
]


function Footer() {
  const usuario = useUsuario()

  const mostrarNavegacion = !esStaff(usuario)
  const enlacesVisibles = usuario
    ? enlaces.filter((e) => e.to !== '/registroUsuario' && e.to !== '/login')
    : enlaces

  return (
    <footer className="footer-lb">
      <div className="container">
        <div className="row gy-4 pb-4">
          {/* Columna 1: Marca */}
          <div className="col-md-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <img
                src="/img/logo-lb.jpeg"
                alt="Liquidadora Abarrotes Lorben"
                width="56"
                height="56"
                style={{ borderRadius: '50%', backgroundColor: '#fff', padding: '2px', objectFit: 'contain' }}
              />
              <div>
                <h1 className="h5 fw-bold mb-0 text-white">Liquidadora Abarrotes Lorben</h1>
                <small style={{ color: 'var(--lb-orange)', letterSpacing: '0.1em', fontSize: '0.7rem', fontWeight: 700 }}>
                  TU ALMACÉN DE CONFIANZA
                </small>
              </div>
            </div>
            <p style={{ color: '#c8d6ce', fontSize: '0.9rem' }}>
              Productos esenciales para tu hogar a precios convenientes y con atención cercana.
            </p>
          </div>

          {/* Columna 2: Navegación */}
          {mostrarNavegacion && (
            <div className="col-md-3">
              <h4 className="footer-lb-titulo">Navegación</h4>
              <ul className="list-unstyled d-flex flex-column gap-2">
                {enlacesVisibles.map((e) => (
                  <li key={e.to}>
                    <NavLink
                      to={e.to}
                      className={({ isActive }) => (isActive ? 'activo' : undefined)}
                    >
                      {e.texto}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Columna 3: Ubicación, Horarios y Redes Sociales */}
          <div className="col-md-5 ms-md-auto">
            <h4 className="footer-lb-titulo">Ubicación y Horarios</h4>

            <div className="d-flex align-items-start gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="var(--lb-orange)" className="mt-1 flex-shrink-0" viewBox="0 0 16 16">
                <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
              </svg>
              <div>
                <p className="mb-0 fw-semibold text-white">
                  Froilán Lagos Sepúlveda 1384, La Florida
                </p>
                <small style={{ color: 'var(--lb-orange)' }}>
                  Referencia: Panadería
                </small>
              </div>
            </div>

            <div className="d-flex align-items-start gap-2 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="var(--lb-orange)" className="mt-1 flex-shrink-0" viewBox="0 0 16 16">
                <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z" />
                <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0" />
              </svg>
              <ul className="list-unstyled small mb-0" style={{ color: '#c8d6ce' }}>
                <li className="mb-1"><strong>Lunes a Viernes:</strong> 10:00 a 19:00 hrs.</li>
                <li className="mb-1"><strong>Sábado:</strong> 10:00 a 15:00 hrs.</li>
                <li><strong>Domingo:</strong> Se avisa por WhatsApp</li>
                <li><strong>Contacto:</strong> +56931801503</li>
              </ul>
            </div>

          </div>
        </div>

        <div
          className="pt-3 d-flex flex-column flex-md-row justify-content-between align-items-center small gap-2"
          style={{ borderTop: '1px solid rgba(255,255,255,0.12)', color: '#9eb3a7' }}
        >
          <p className="mb-0">© 2026 Liquidadora Abarrotes Lorben · Todos los derechos reservados</p>
          <span>PRODUCTOS BÁSICOS, ATENCIÓN CERCANA.</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer