import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CrearUsuario from '../views/crearUsuario'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const REGION = 'Región Metropolitana de Santiago'

const simularApi = (respuestaCrear = respuesta({ id_usuario: 9 }, true, 201)) =>
  apiFetch.mockImplementation((url, opciones) => {
    if (url.startsWith('/api/regiones')) return Promise.resolve(respuesta([{ id_region: 7, nombre_region: REGION }]))
    if (url.startsWith('/api/comunas')) return Promise.resolve(respuesta([{ id_comuna: 127, nombre_comuna: 'La Florida' }]))
    if (opciones?.method === 'POST') return Promise.resolve(respuestaCrear)
    return Promise.resolve(respuesta({}))
  })

async function llenar(user, rol) {
  await user.type(screen.getByLabelText('RUN'), '123456785')
  await user.type(screen.getByLabelText('Nombre'), 'Vera')
  await user.type(screen.getByLabelText('Apellidos'), 'Soto')
  await user.type(screen.getByLabelText('Correo Electrónico'), 'vendedor2@duocuc.cl')
  await user.type(screen.getByLabelText('Contraseña'), 'vend1234')
  await user.type(screen.getByLabelText('Dirección'), 'Calle Falsa 456')
  await screen.findByRole('option', { name: REGION })
  await user.selectOptions(screen.getByLabelText('Región'), REGION)
  await screen.findByRole('option', { name: 'La Florida' })
  await user.selectOptions(screen.getByLabelText('Comuna'), 'La Florida')
  await user.selectOptions(screen.getByLabelText('Rol del Usuario'), rol)
}

describe('Vista Crear Usuario (Admin)', () => {
  it('crea un Vendedor eligiendo el rol y vuelve a la lista', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    simularApi()

    renderConRuta(<CrearUsuario />, '/crearUsuario', '/crearUsuario')
    expect(screen.getByLabelText('Comuna')).toBeDisabled()
    await llenar(user, 'Vendedor')
    await user.click(screen.getByRole('button', { name: 'Registrar Usuario' }))

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/listarUsuarios'))
    expect(alerta).toHaveBeenCalledWith('¡Usuario registrado con éxito!')

    const post = apiFetch.mock.calls.find(([, o]) => o?.method === 'POST')
    expect(post[0]).toBe('/api/usuarios')
    expect(JSON.parse(post[1].body)).toMatchObject({
      correo: 'vendedor2@duocuc.cl',
      id_rol: 3,
      id_region: 7,
      id_comuna: 127,
    })
  })

  it('crea un Administrador (rol 2)', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    simularApi()

    renderConRuta(<CrearUsuario />, '/crearUsuario', '/crearUsuario')
    await llenar(user, 'Administrador')
    await user.click(screen.getByRole('button', { name: 'Registrar Usuario' }))

    await waitFor(() => expect(apiFetch.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(true))
    const post = apiFetch.mock.calls.find(([, o]) => o?.method === 'POST')
    expect(JSON.parse(post[1].body).id_rol).toBe(2)
  })

  it('muestra el error del backend si el RUN o el correo ya existen', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    simularApi(respuesta({ error: 'No se pudo guardar: datos duplicados o con registros relacionados' }, false, 409))

    renderConRuta(<CrearUsuario />, '/crearUsuario', '/crearUsuario')
    await llenar(user, 'Cliente')
    await user.click(screen.getByRole('button', { name: 'Registrar Usuario' }))

    await waitFor(() =>
      expect(alerta).toHaveBeenCalledWith('No se pudo guardar: datos duplicados o con registros relacionados'),
    )
    expect(screen.queryByTestId('ubicacion')).not.toBeInTheDocument()
  })
})