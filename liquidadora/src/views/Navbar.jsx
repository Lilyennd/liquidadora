import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Offcanvas } from 'bootstrap'
import { quitar, useCarrito, vaciar } from './productos'
import { cerrarSesion, esAdmin, esVendedor, esStaff, useUsuario } from '../services/sesion'
import CarritoLateral from './Carrito'

function MenuAdmin() {
  return (
    <ul className="navbar-nav mx-auto" id="menuAdmin" style={{ display: 'flex' }}>
      <li className="nav-item"><NavLink className="nav-link" to="/admin">Dashboard</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/adminOrdenes">Órdenes</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/inventario">Productos</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/productosCriticos">Críticos</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/adminCategorias">Categorías</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/adminContactos">Mensajes</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/gestionBlogs">Blogs</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/listarUsuarios">Usuarios</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/reportes">Reportes</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/perfil">Perfil</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/home">Tienda</NavLink></li>
    </ul>
  )
}

function MenuVendedor() {
  return (
    <ul className="navbar-nav mx-auto" id="menuVendedor" style={{ display: 'flex' }}>
      <li className="nav-item"><NavLink className="nav-link" to="/inventario">Productos</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/adminOrdenes">Órdenes</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/perfil">Mi perfil</NavLink></li>
    </ul>
  )
}

function MenuComprador({ conSesion }) {
  return (
    <ul className="navbar-nav mx-auto align-items-center gap-lg-3" id="menuComprador">
      <li className="nav-item"><NavLink className="nav-link" to="/home">Inicio</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/productos">Productos</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/categorias">Categorías</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/ofertas">Ofertas</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/nosotros">Nosotros</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/blogs">Blogs</NavLink></li>
      <li className="nav-item"><NavLink className="nav-link" to="/contacto">Contacto</NavLink></li>
      {conSesion && <li className="nav-item"><NavLink className="nav-link" to="/perfil">Mi perfil</NavLink></li>}
    </ul>
  )
}

function Navbar() {
  const navigate = useNavigate()
  const carrito = useCarrito()
  const usuario = useUsuario()
  const admin = esAdmin(usuario)
  const vendedor = esVendedor(usuario)
  const staff = esStaff(usuario)
  const [terminoBusqueda, setTerminoBusqueda] = useState('')

  const buscarProductos = (e) => {
    e.preventDefault()
    const consulta = terminoBusqueda.trim()
    navigate(consulta ? `/productos?q=${encodeURIComponent(consulta)}` : '/productos')
  }

  const cerrar = () => {
    cerrarSesion()
    navigate('/home')
  }

  const irAPagar = () => {
    if (carrito.length === 0) {
      alert('Tu carrito está vacío.')
      return
    }
    const panel = document.getElementById('carritoLateral')
    const instancia = panel && Offcanvas.getInstance(panel)
    if (instancia) instancia.hide()
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
    document.querySelectorAll('.offcanvas-backdrop').forEach((el) => el.remove())
    navigate('/checkout')
  }

  return (
    <>
      <div className="lb-topbar py-2 px-3">
        <div className="container d-flex justify-content-between align-items-center">
          <span>DESPACHO LOCAL RÁPIDO Y SEGURO</span>
          <span className="d-none d-md-inline">PRODUCTOS ESENCIALES A PRECIOS JUSTOS</span>
        </div>
      </div>

      <nav className="navbar navbar-expand-lg lb-navbar py-3">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2" to="/home">
            <img
              src="/img/logo-lb.jpeg"
              alt="Liquidadora LB"
              width="48"
              height="48"
              style={{ objectFit: 'contain', borderRadius: '50%' }}
            />
            <div className="d-flex flex-column">
              <span className="fw-bold lh-1" style={{ color: 'var(--lb-green-dark)', fontSize: '1.3rem' }}>
                Liquidadora
              </span>
              <small style={{ color: 'var(--lb-orange)', fontSize: '0.65rem', letterSpacing: '0.1em', fontWeight: 700 }}>
                TU ALMACÉN DE CONFIANZA
              </small>
            </div>
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarSupportedContent"
            aria-controls="navbarSupportedContent"
            aria-expanded="false"
            aria-label="Abrir menú"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="navbarSupportedContent">
            {admin ? <MenuAdmin/> : vendedor ? <MenuVendedor/> : <MenuComprador conSesion={!!usuario}/>}

            <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0">
              {!staff && (
                <button
                  className="btn rounded-pill px-3 position-relative"
                  style={{ border: '1px solid var(--lb-border)', backgroundColor: '#fff', color: 'var(--lb-green-dark)' }}
                  type="button"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#carritoLateral"
                  aria-controls="carritoLateral"
                  id="btnCarrito"
                >
                  🛒 Carrito
                  <span
                    id="contadorCarrito"
                    className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
                    style={{ backgroundColor: 'var(--lb-orange)' }}
                  >
                    {carrito.length}
                  </span>
                </button>
              )}

              {usuario ? (
                <button className="btn btn-sm btn-outline-danger" id="btnCerrarSesion" onClick={cerrar}>
                  Cerrar sesión
                </button>
              ) : (
                <Link className="btn btn-sm btn-lb-primary" id="btnIniciarSesion" to="/login">
                  Iniciar sesión
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {!staff && (
        <CarritoLateral carrito={carrito} onQuitar={(i) => quitar(carrito, i)}
          onVaciar={vaciar}
          onPagar={irAPagar}
        />
      )}
    </>
  ) 
}

export default Navbar