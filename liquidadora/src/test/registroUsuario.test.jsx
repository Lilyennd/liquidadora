import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RegistroUsuario from '../views/registroUsuario'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const REGION = 'Región Metropolitana de Santiago'

function simularApi(respuestaRegistro = respuesta({ id_usuario: 9 }, true, 201)) {
  apiFetch.mockImplementation((url, opciones) => {
    if (url.startsWith('/api/regiones')) return Promise.resolve(respuesta([{ id_region: 7, nombre_region: REGION }]))
    if (url.startsWith('/api/comunas')) return Promise.resolve(respuesta([{ id_comuna: 127, nombre_comuna: 'La Florida' }]))
    if (opciones?.method === 'POST') return Promise.resolve(respuestaRegistro)
    return Promise.resolve(respuesta({}))
  })
}

async function llenarFormulario(user, run) {
  await user.type(screen.getByLabelText('RUN'), run)
  await user.type(screen.getByLabelText('Nombre'), 'Carlos')
  await user.type(screen.getByLabelText('Apellidos'), 'Muñoz')
  await user.type(screen.getByLabelText('Correo Electrónico'), 'carlos@gmail.com')
  await user.type(screen.getByLabelText('Contraseña'), 'cli12345')
  await user.type(screen.getByLabelText('Dirección'), 'Los Leones 789')
  await screen.findByRole('option', { name: REGION })
  await user.selectOptions(screen.getByLabelText('Región'), REGION)
  await screen.findByRole('option', { name: 'La Florida' })
  await user.selectOptions(screen.getByLabelText('Comuna'), 'La Florida')
}

describe('Vista Registro de Usuario', () => {
  it('carga región y comuna, registra al cliente y redirige al login', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    simularApi()

    renderConRuta(<RegistroUsuario />, '/registroUsuario', '/registroUsuario')
    expect(screen.getByLabelText('Comuna')).toBeDisabled()
    await llenarFormulario(user, '123456785')
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login'))
    expect(alerta).toHaveBeenCalledWith('¡Usuario registrado con éxito! Ya puedes iniciar sesión.')

    const post = apiFetch.mock.calls.find(([, o]) => o?.method === 'POST')
    expect(post[0]).toBe('/api/usuarios')
    expect(JSON.parse(post[1].body)).toMatchObject({
      run: '123456785',
      nombre: 'Carlos',
      correo: 'carlos@gmail.com',
      direccion: 'Los Leones 789',
      id_rol: 1,
      id_region: 7,
      id_comuna: 127,
    })
  })

  it('rechaza un RUN inválido sin llamar al backend', async () => {
    const user = userEvent.setup()
    simularApi()

    renderConRuta(<RegistroUsuario />, '/registroUsuario', '/registroUsuario')
    await llenarFormulario(user, '123')
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(await screen.findByText('RUN inválido. Debe tener entre 7 y 9 caracteres, sin puntos ni guion.')).toBeInTheDocument()
    expect(apiFetch.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false)
  })

  it('muestra el mensaje del backend cuando el RUN o el correo ya existen', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    simularApi(respuesta({ error: 'No se pudo guardar: datos duplicados o con registros relacionados' }, false, 409))

    renderConRuta(<RegistroUsuario />, '/registroUsuario', '/registroUsuario')
    await llenarFormulario(user, '123456785')
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    await waitFor(() =>
      expect(alerta).toHaveBeenCalledWith('No se pudo guardar: datos duplicados o con registros relacionados'),
    )
    expect(screen.queryByTestId('ubicacion')).not.toBeInTheDocument()
  })
})