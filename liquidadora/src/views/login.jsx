import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'
import { guardarUsuario } from '../services/sesion'


const DOMINIOS_PERMITIDOS = ['@duoc.cl', '@duocuc.cl', '@profesor.duoc.cl', '@gmail.com']
const MENSAJE_DOMINIOS = 'Usa un correo @duoc.cl, @duocuc.cl, @profesor.duoc.cl o @gmail.com.'

const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)

// Solo correos de los dominios que acepta el cliente
function correoPermitido(correo) {
  const c = String(correo || '').trim().toLowerCase()
  return correoValido(c) && DOMINIOS_PERMITIDOS.some((dominio) => c.endsWith(dominio))
}

export default function Login() {
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [errorCorreo, setErrorCorreo] = useState('')
  const [errorPassword, setErrorPassword] = useState('')

  const redirigirSegunRol = (rol) => {
    if (rol === 2) {
      navigate('/admin')      
    } else if (rol === 3) {
      navigate('/inventario') 
    } else {
      navigate('/home')       
    }
  }

  
  useEffect(() => {
    const inicializarGoogle = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
        })

        const divBoton = document.getElementById('googleBtnDiv')
        if (divBoton) {

          const anchoDisponible = divBoton.parentElement.clientWidth

          const ancho = Math.min(320, Math.max(200, anchoDisponible))

  
          window.google.accounts.id.renderButton(divBoton, {
            theme: 'outline',
            size: 'large',
            width: ancho,
            text: 'signin_with',
          })
        }
      }
    }


    if (window.google?.accounts?.id) {
      inicializarGoogle()
    } else {
      const timer = setTimeout(inicializarGoogle, 1000)
      return () => clearTimeout(timer)
    }
  }, [])


  const handleGoogleResponse = async (response) => {
    try {
      const res = await apiFetch('/api/login/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorPassword(data.error || 'Error al iniciar sesión con Google')
        return
      }
      guardarUsuario(data.usuario, data.token)
      redirigirSegunRol(data.usuario.id_rol)
    } catch (err) {
      console.error('Error Google Auth:', err)
      setErrorPassword('No se pudo conectar con el servidor de autenticación.')
    }
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorCorreo('')
    setErrorPassword('')

    const correoLimpio = correo.trim()

    let hayError = false
    if (!correoLimpio) {
      setErrorCorreo('El correo es obligatorio.')
      hayError = true
    } else if (correoLimpio.length > 100) {
      setErrorCorreo('El correo no puede superar 100 caracteres.')
      hayError = true
    } else if (!correoValido(correoLimpio)) {
      setErrorCorreo('Ingresa un correo válido, por ejemplo nombre@gmail.com.')
      hayError = true
    } else if (!correoPermitido(correoLimpio)) {
      setErrorCorreo(MENSAJE_DOMINIOS)
      hayError = true
    }

    if (!password) {
      setErrorPassword('La contraseña es obligatoria.')
      hayError = true
    } else if (password.length < 4 || password.length > 10) {
      setErrorPassword('La contraseña debe tener entre 4 y 10 caracteres.')
      hayError = true
    }
    if (hayError) return

    try {
      const respuesta = await apiFetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoLimpio, password }),
      })

      const data = await respuesta.json()

      if (!respuesta.ok) {
        setErrorPassword(data.error || 'No se pudo iniciar sesión')
        return
      }


      guardarUsuario(data.usuario, data.token)
      redirigirSegunRol(data.usuario.id_rol)
    } catch (error) {
      console.error('Error de red:', error)
      setErrorPassword('No se pudo conectar con el servidor.')
    }
  }

  return (
    <main className="background min-vh-100">
      <div className="container">
        <div className="row justify-content-center align-items-center min-vh-100 py-4">
          <div className="col-md-6 col-lg-5">
            <section className="card lb-contacto-card" aria-labelledby="tituloLogin">
              <div className="card-body p-4 p-md-5">
                <h1 className="lb-contacto-titulo text-center mb-4" id="tituloLogin">Iniciar sesión</h1>

                <form id="formLogin" noValidate onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label htmlFor="correo" className="form-label">Correo electrónico</label>
                    <input
                      type="email"
                      className={'form-control' + (errorCorreo ? ' is-invalid' : '')}
                      id="correo"
                      placeholder="nombre@gmail.com"
                      maxLength={100}
                      autoComplete="email"
                      inputMode="email"
                      required
                      aria-invalid={errorCorreo ? 'true' : 'false'}
                      aria-describedby={errorCorreo ? 'error-correo' : undefined}
                      value={correo}
                      onChange={(e) => {
                        setCorreo(e.target.value)
                        setErrorCorreo('')
                      }}
                    />
                    <div className="form-text text-danger" id="error-correo" role="alert">{errorCorreo}</div>
                  </div>
                  <div className="mb-3">
                    <label htmlFor="password" className="form-label">Contraseña</label>
                    <input
                      type="password"
                      className={'form-control' + (errorPassword ? ' is-invalid' : '')}
                      id="password"
                      placeholder="••••••••"
                      minLength={4}
                      maxLength={10}
                      autoComplete="current-password"
                      required
                      aria-invalid={errorPassword ? 'true' : 'false'}
                      aria-describedby={errorPassword ? 'error-password' : 'ayuda-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setErrorPassword('')
                      }}
                    />
                    <div className="form-text" id="ayuda-password">Entre 4 y 10 caracteres.</div>
                    <div className="form-text text-danger" id="error-password" role="alert">{errorPassword}</div>
                  </div>
                  <button type="submit" className="btn btn-lb-primary w-100 py-2 mt-2">Entrar</button>
                </form>

                <div className="text-center my-3">
                  <span className="text-muted small">o inicia sesión con</span>
                </div>

                <div className="d-flex justify-content-center mb-3 overflow-hidden">
                  <div id="googleBtnDiv"></div>
                </div>

                <p className="text-center mt-3 mb-0">
                  ¿No tienes cuenta? <Link to="/registroUsuario" className="lb-link">Regístrate</Link>
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}

