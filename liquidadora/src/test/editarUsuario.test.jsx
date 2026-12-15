import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EditarUsuario from '../views/editarUsuario'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const usuario = {
  id_usuario: 1, run: '33333333K', nombre: 'Carlos', apellidos: 'Muñoz', correo: 'c@gmail.com',
  telefono: null, direccion: 'Los Leones 789', id_region: 7, id_comuna: 127, id_rol: 1,
}

const iniciarSesion = (id_usuario, id_rol) =>
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario, id_rol }))

describe('Vista Editar Usuario', () => {
  it('sin id en la URL avisa y manda al perfil', async () => {
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    renderConRuta(<EditarUsuario />, '/editarUsuario', '/editarUsuario')

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/perfil'))
    expect(alerta).toHaveBeenCalledWith('No se especificó un usuario para editar.')
  })

  it('el cliente edita y guarda sin ver el selector de rol', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    iniciarSesion(1, 1)
    apiFetch.mockImplementation((url, o) => Promise.resolve(respuesta(o?.method === 'PUT' ? {} : usuario)))

    renderConRuta(<EditarUsuario />, '/editarUsuario/1', '/editarUsuario/:id')
    const nombre = await screen.findByDisplayValue('Carlos')
    expect(screen.queryByLabelText('Rol del usuario')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/perfil')

    await user.clear(nombre)
    await user.type(nombre, 'Carlos Andrés')
    await user.click(screen.getByRole('button', { name: 'Guardar Cambios' }))

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/perfil'))
    expect(alerta).toHaveBeenCalledWith('¡Usuario actualizado con éxito!')
    const put = apiFetch.mock.calls.find(([, o]) => o?.method === 'PUT')
    expect(JSON.parse(put[1].body)).toMatchObject({ nombre: 'Carlos Andrés' })
  })

  it('el admin ve el rol (deshabilitado en su cuenta) y cancela a /listarUsuarios', async () => {
    iniciarSesion(2, 2)
    apiFetch.mockResolvedValue(respuesta({ ...usuario, id_usuario: 2, id_rol: 2 }))
    const { unmount } = renderConRuta(<EditarUsuario />, '/editarUsuario/2', '/editarUsuario/:id')
    expect(await screen.findByLabelText('Rol del usuario')).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/listarUsuarios')
    unmount()

    apiFetch.mockResolvedValue(respuesta(usuario))
    renderConRuta(<EditarUsuario />, '/editarUsuario/1', '/editarUsuario/:id')
    expect(await screen.findByLabelText('Rol del usuario')).toBeEnabled()
  })
})