import { useState } from 'react'
import { apiFetch } from '../services/api'

const DOMINIOS_PERMITIDOS = ['@duoc.cl', '@duocuc.cl', '@profesor.duoc.cl', '@gmail.com']
const MENSAJE_DOMINIOS = 'Usa un correo @duoc.cl, @duocuc.cl, @profesor.duoc.cl o @gmail.com.'

const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)

// Solo correos de los dominios que acepta el cliente
function correoPermitido(correo) {
  const c = String(correo || '').trim().toLowerCase()
  return correoValido(c) && DOMINIOS_PERMITIDOS.some((dominio) => c.endsWith(dominio))
}

const formularioVacio = { nombre: '', correo: '', comentario: '' }
const MAX_NOMBRE = 100
const MAX_CORREO = 100
const MAX_COMENTARIO = 500

// Se mantiene exportada: la usan otras vistas y las pruebas
export { correoValido }

// Devuelve un objeto { campo: 'mensaje' } solo con los campos que tienen error
export function validarContacto(datos) {
  const errores = {}
  const nombre = datos.nombre.trim()
  const correo = datos.correo.trim()
  const comentario = datos.comentario.trim()

  if (!nombre) errores.nombre = 'El nombre es obligatorio.'
  else if (nombre.length > MAX_NOMBRE) errores.nombre = `El nombre no puede superar ${MAX_NOMBRE} caracteres.`

  if (!correo) errores.correo = 'El correo es obligatorio.'
  else if (correo.length > MAX_CORREO) errores.correo = `El correo no puede superar ${MAX_CORREO} caracteres.`
  else if (!correoValido(correo)) errores.correo = 'Ingresa un correo válido, por ejemplo nombre@gmail.com.'
  else if (!correoPermitido(correo)) errores.correo = MENSAJE_DOMINIOS

  if (!comentario) errores.comentario = 'El comentario es obligatorio.'
  else if (comentario.length > MAX_COMENTARIO) {
    errores.comentario = `El comentario no puede superar ${MAX_COMENTARIO} caracteres.`
  }

  return errores
}

function CampoFormulario({ id, etiqueta, error, ayuda, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{etiqueta}</label>
      {children}
      {ayuda && !error && <div className="form-text" id={`${id}-ayuda`}>{ayuda}</div>}
      {error && (
        <div className="form-text text-danger" id={`${id}-error`} role="alert">{error}</div>
      )}
    </div>
  )
}

export default function Contacto() {
  const [datos, setDatos] = useState(formularioVacio)
  const [errores, setErrores] = useState({})
  const [tocados, setTocados] = useState({})
  const [estado, setEstado] = useState(null) // { tipo: 'ok' | 'error', texto }
  const [enviando, setEnviando] = useState(false)

  // Valida en tiempo real, mostrando solo los errores de campos ya visitados
  const revalidar = (nuevosDatos, camposTocados) => {
    const todos = validarContacto(nuevosDatos)
    const visibles = {}
    Object.keys(todos).forEach((campo) => {
      if (camposTocados[campo]) visibles[campo] = todos[campo]
    })
    setErrores(visibles)
  }

  const handleChange = (e) => {
    const { id, value } = e.target
    const nuevos = { ...datos, [id]: value }
    setDatos(nuevos)
    setEstado(null)
    revalidar(nuevos, tocados)
  }

  const handleBlur = (e) => {
    const nuevosTocados = { ...tocados, [e.target.id]: true }
    setTocados(nuevosTocados)
    revalidar(datos, nuevosTocados)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const todos = validarContacto(datos)
    setTocados({ nombre: true, correo: true, comentario: true })
    setErrores(todos)
    if (Object.keys(todos).length > 0) {
      setEstado({ tipo: 'error', texto: 'Revisa los campos marcados antes de enviar.' })
      return
    }

    setEnviando(true)
    try {
      const respuesta = await apiFetch('/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          comentario: datos.comentario.trim(),
        }),
      })
      if (!respuesta.ok) throw new Error('El servidor rechazó el mensaje')
      setEstado({ tipo: 'ok', texto: '¡Gracias! Tu mensaje fue enviado.' })
      setDatos(formularioVacio)
      setTocados({})
      setErrores({})
    } catch (error) {
      console.log('Error al enviar el contacto:', error)
      setEstado({ tipo: 'error', texto: 'Hubo un problema al enviar tu mensaje. Intenta de nuevo.' })
    } finally {
      setEnviando(false)
    }
  }

  const atributos = (id) => ({
    id,
    value: datos[id],
    onChange: handleChange,
    onBlur: handleBlur,
    'aria-invalid': errores[id] ? 'true' : 'false',
    'aria-describedby': errores[id] ? `${id}-error` : undefined,
    className: 'form-control' + (errores[id] ? ' is-invalid' : ''),
  })

  return (
    <main className="background min-vh-100">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-7 col-lg-5">
            <section className="card lb-contacto-card" aria-labelledby="tituloContacto">
              <div className="card-body p-4 p-md-5">
                <div className="text-center mb-4">
                  <span className="lb-eyebrow">Escríbenos</span>
                  <h1 className="lb-contacto-titulo" id="tituloContacto">Formulario de contacto</h1>
                  <p className="lb-subtitulo mb-0">Cuéntanos qué necesitas y te responderemos a la brevedad.</p>
                </div>

                <form id="formContact" noValidate onSubmit={handleSubmit}>
                  <CampoFormulario id="nombre" etiqueta="Nombre completo" error={errores.nombre}>
                    <input
                      {...atributos('nombre')}
                      type="text"
                      placeholder="Ingresa tu nombre"
                      maxLength={MAX_NOMBRE}
                      autoComplete="name"
                    />
                  </CampoFormulario>

                  <CampoFormulario
                    id="correo"
                    etiqueta="Correo electrónico"
                    error={errores.correo}
                    ayuda="Aceptamos correos @duoc.cl, @duocuc.cl, @profesor.duoc.cl y @gmail.com."
                  >
                    <input
                      {...atributos('correo')}
                      type="email"
                      placeholder="nombre@gmail.com"
                      maxLength={MAX_CORREO}
                      autoComplete="email"
                      inputMode="email"
                    />
                  </CampoFormulario>

                  <CampoFormulario id="comentario" etiqueta="Comentario" error={errores.comentario}>
                    <textarea
                      {...atributos('comentario')}
                      rows={5}
                      placeholder="Escribe tu comentario..."
                      maxLength={MAX_COMENTARIO}
                      autoComplete="off"
                    />
                    <div className="form-text text-end">
                      {datos.comentario.length}/{MAX_COMENTARIO}
                    </div>
                  </CampoFormulario>

                  {estado && (
                    <div
                      className={`alert ${estado.tipo === 'ok' ? 'alert-success' : 'alert-danger'} py-2`}
                      role={estado.tipo === 'ok' ? 'status' : 'alert'}
                    >
                      {estado.texto}
                    </div>
                  )}

                  <button type="submit" className="btn btn-lb-primary w-100 py-2 mt-2" disabled={enviando}>
                    {enviando ? 'Enviando...' : 'Enviar mensaje'}
                  </button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
