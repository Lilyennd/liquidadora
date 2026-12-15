import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import Perfil from '../views/perfil'
import { usuariosApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, usuariosApi: { obtener: vi.fn() } }))

const datos = {
  id_usuario: 3, nombre: 'Carlos', apellidos: 'Muñoz', run: '33333333K',
  correo: 'cliente@gmail.com', telefono: '+56933333333',
}

describe('Vista Perfil', () => {
  it('cliente: muestra sus datos y enlaza a editar y a sus compras', async () => {
    localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 3, id_rol: 1 }))
    usuariosApi.obtener.mockResolvedValue(datos)

    renderConRuta(<Perfil />, '/perfil', '/perfil')

    expect(await screen.findByText('Carlos Muñoz')).toBeInTheDocument()
    expect(usuariosApi.obtener).toHaveBeenCalledWith(3)
    expect(screen.getByText('33333333K')).toBeInTheDocument()
    expect(screen.getByText('cliente@gmail.com')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar datos' })).toHaveAttribute('href', '/editarUsuario/3')
    expect(screen.getByRole('link', { name: 'Mis compras' })).toHaveAttribute('href', '/historialCompras/3')
  })

  it.each([[2, 'administrador'], [3, 'vendedor']])('%i (%s): no ve "Mis compras"', async (id_rol) => {
    localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 3, id_rol }))
    usuariosApi.obtener.mockResolvedValue(datos)

    renderConRuta(<Perfil />, '/perfil', '/perfil')

    expect(await screen.findByRole('link', { name: 'Editar datos' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mis compras' })).not.toBeInTheDocument()
  })

  it('sin sesión muestra el aviso "Debes iniciar sesión."', () => {
    renderConRuta(<Perfil />, '/perfil', '/perfil')

    expect(screen.getByText('Debes iniciar sesión.')).toBeInTheDocument()
    expect(usuariosApi.obtener).not.toHaveBeenCalled()
  })
})