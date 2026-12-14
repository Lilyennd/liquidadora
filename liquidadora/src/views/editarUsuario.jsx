import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../services/api'
import { esAdmin, guardarUsuario, useUsuario } from '../services/sesion'

export default function EditarUsuario() {
  const navigate = useNavigate()

  const { id: idUsuario } = useParams()
  const avisado = useRef(false)
  const sesion = useUsuario()

  const admin = esAdmin(sesion)
  const volverA = admin ? '/listarUsuarios' : '/perfil'

  const esPropiaCuenta = !!sesion && String(sesion.id_usuario) === String(idUsuario)

  const [datos, setDatos] = useState({
    run: '', nombre: '', apellidos: '', correo: '', telefono: '', direccion: '',
  })
  const [otros, setOtros] = useState({ id_region: null, id_comuna: null, id_rol: null })
  const [errorTelefono, setErrorTelefono] = useState('')

  useEffect(() => {
    if (!idUsuario) {
      if (!avisado.current) {
        avisado.current = true
        alert('No se especificó un usuario para editar.')
      }
      navigate('/perfil')
      return
    }

    let vigente = true
    apiFetch(`/api/usuarios/${idUsuario}`)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error('No se pudo encontrar el usuario.')
        return respuesta.json()
      })
      .then((usuario) => {
        if (!vigente) return
        setDatos({
          run: usuario.run || '',
          nombre: usuario.nombre || '',
          apellidos: usuario.apellidos || '',
          correo: usuario.correo || '',
          telefono: usuario.telefono || '',
          direccion: usuario.direccion || '',
        })
        setOtros({
          id_region: usuario.id_region ?? null,
          id_comuna: usuario.id_comuna ?? null,
          id_rol: usuario.id_rol ?? null,
        })
      })
      .catch((error) => {
        if (!vigente) return
        console.log('Error al cargar:', error)
        alert('No se pudieron cargar los datos del usuario.')
        navigate('/perfil')
      })

    return () => {
      vigente = false
    }
  }, [idUsuario, navigate])

  const handleChange = (e) => {
    const { id, value } = e.target
    setDatos((prev) => ({ ...prev, [id]: value }))
    if (id === 'telefono') setErrorTelefono('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const telefono = datos.telefono.trim()
    if (telefono && !/^\+?[0-9 ]{8,15}$/.test(telefono)) {
      setErrorTelefono('Teléfono inválido. Ejemplo: +56912345678')
      return
    }
    setErrorTelefono('')

    const cuerpo = {
      run: datos.run.trim(),
      nombre: datos.nombre.trim(),
      apellidos: datos.apellidos.trim(),
      correo: datos.correo.trim(),
      telefono,
      direccion: datos.direccion.trim(),
      ...(otros.id_region && { region: { id_region: otros.id_region } }),
      ...(otros.id_comuna && { comuna: { id_comuna: otros.id_comuna } }),
      ...(admin && otros.id_rol && { rol: { id_rol: otros.id_rol } }),
    }

    apiFetch(`/api/usuarios/${idUsuario}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
      .then((respuesta) => {
        if (respuesta.ok) {
          if (esPropiaCuenta) {
            guardarUsuario({
              ...sesion,
              nombre: cuerpo.nombre,
              apellidos: cuerpo.apellidos,
              correo: cuerpo.correo,
              telefono: cuerpo.telefono,
            })
          }
          alert('¡Usuario actualizado con éxito!')
          navigate(volverA)
        } else {
          return respuesta.json().then((data) => {
            alert(data.error || 'No se pudo actualizar el usuario.')
          })
        }
      })
      .catch((error) => {
        console.log('Error de red:', error)
        alert('Error al conectar con el servidor.')
      })
  }

  return (
    <div className="background min-vh-100">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="card shadow border-0 rounded-4 p-4">
              <h3 className="text-center mb-4 fw-bold">Editar Usuario</h3>
              <div id="mensajeUsuario"></div>
              <form id="formEditarUsuario" onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="run">RUN</label>
                  <input type="text" className="form-control" id="run" maxLength={9} required
                    value={datos.run} onChange={handleChange} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="nombre">Nombre</label>
                  <input type="text" className="form-control" id="nombre" required
                    value={datos.nombre} onChange={handleChange} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="apellidos">Apellidos</label>
                  <input type="text" className="form-control" id="apellidos" required
                    value={datos.apellidos} onChange={handleChange} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="correo">Correo electrónico</label>
                  <input type="email" className="form-control" id="correo" required
                    value={datos.correo} onChange={handleChange} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="telefono">Teléfono (opcional)</label>
                  <input type="text" id="telefono" placeholder="+56912345678" maxLength={15}
                    className={`form-control${errorTelefono ? ' is-invalid' : ''}`}
                    value={datos.telefono} onChange={handleChange} />
                  <div className="invalid-feedback">{errorTelefono}</div>
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="direccion">Dirección</label>
                  <input type="text" className="form-control" id="direccion" maxLength={300}
                    placeholder="Calle, número, depto"
                    value={datos.direccion} onChange={handleChange} />
                </div>
                {admin && (
                  <div className="mb-3">
                    <label className="form-label" htmlFor="id_rol">Rol del usuario</label>
                    <select
                      className="form-select"
                      id="id_rol"
                      value={otros.id_rol ?? 1}
                      disabled={esPropiaCuenta}
                      onChange={(e) => setOtros((prev) => ({ ...prev, id_rol: Number(e.target.value) }))}
                    >
                      <option value={1}>Cliente</option>
                      <option value={2}>Administrador</option>
                      <option value={3}>Vendedor</option>
                    </select>
                  </div>
                )}
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-warning flex-fill fw-bold">Guardar Cambios</button>
                  <Link to={volverA} className="btn btn-outline-secondary flex-fill">Cancelar</Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      <br />
    </div>
  )
}