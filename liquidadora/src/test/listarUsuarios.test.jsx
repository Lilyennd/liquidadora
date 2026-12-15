import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ListarUsuarios from '../views/listarUsuarios'
import { apiFetch, usuariosApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  usuariosApi: { eliminar: vi.fn() },
}))

const usuarios = [
  { id_usuario: 1, run: '11111111K', nombre: 'Admin', apellidos: 'Liquidadora', correo: 'admin@profesor.duoc.cl', id_rol: 2 },
  { id_usuario: 2, run: '33333333K', nombre: 'Carlos', apellidos: 'Muñoz', correo: 'cliente@gmail.com', id_rol: 1 },
  { id_usuario: 3, run: '22222222K', nombre: 'Vera', apellidos: 'Soto', correo: 'vendedor@duocuc.cl', id_rol: 3 },
]

describe('Vista Listar Usuarios (Admin)', () => {
  it('muestra los usuarios con su rol y los enlaces de editar, historial y nuevo usuario', async () => {
    apiFetch.mockResolvedValue(respuesta(usuarios))

    renderConRuta(<ListarUsuarios />, '/listarUsuarios', '/listarUsuarios')

    expect(await screen.findByText('cliente@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('Cliente')).toBeInTheDocument()
    expect(screen.getByText('Vendedor')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/usuarios')
    expect(screen.getAllByRole('link', { name: 'Editar' })[1]).toHaveAttribute('href', '/editarUsuario/2')
    expect(screen.getAllByRole('link', { name: 'Historial' })[2]).toHaveAttribute('href', '/historialCompras/3')
    expect(screen.getByRole('link', { name: 'Nuevo usuario' })).toHaveAttribute('href', '/crearUsuario')
  })

  it('no permite eliminar la propia cuenta y desactiva a otro usuario', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 1, id_rol: 2 }))
    apiFetch.mockResolvedValue(respuesta(usuarios))
    usuariosApi.eliminar.mockResolvedValue(null)

    renderConRuta(<ListarUsuarios />, '/listarUsuarios', '/listarUsuarios')
    await screen.findByText('cliente@gmail.com')

    const botones = screen.getAllByRole('button', { name: 'Eliminar' })
    expect(botones).toHaveLength(2)

    await user.click(botones[0])
    await waitFor(() => expect(usuariosApi.eliminar).toHaveBeenCalledWith(2))
    expect(alerta).toHaveBeenCalledWith('Usuario desactivado correctamente.')
  })

  it('avisa cuando no hay usuarios y cuando falla la carga', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockResolvedValue(respuesta([]))
    const { unmount } = renderConRuta(<ListarUsuarios />, '/listarUsuarios', '/listarUsuarios')
    expect(await screen.findByText('No hay usuarios registrados.')).toBeInTheDocument()
    unmount()

    apiFetch.mockResolvedValue(respuesta({ error: 'No tienes permisos para esta acción' }, false, 403))
    renderConRuta(<ListarUsuarios />, '/listarUsuarios', '/listarUsuarios')
    expect(await screen.findByText('No se pudieron cargar los usuarios.')).toBeInTheDocument()
  })
})