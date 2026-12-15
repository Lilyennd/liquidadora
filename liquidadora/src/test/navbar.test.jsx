import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Navbar from '../views/Navbar'
import { renderConRuta } from './utils'

vi.mock('bootstrap', () => ({
  Offcanvas: class {
    static getInstance() {
      return null
    }
    hide() {}
  },
}))

const iniciarSesion = (id_rol) =>
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 5, id_rol, nombre: 'Carlos' }))

describe('Componente Navbar', () => {
  it('visitante: menú de la tienda, contador del carrito y "Iniciar sesión"', () => {
    localStorage.setItem('carrito', JSON.stringify([
      { nombre: 'Masa Prepizza', precio: 1000, id_producto: 1 },
      { nombre: 'Aceite de Oliva 500 ml', precio: 3000, id_producto: 8 },
    ]))

    renderConRuta(<Navbar />, '/home', '/home')

    ;['Inicio', 'Productos', 'Categorías', 'Ofertas', 'Nosotros', 'Blogs', 'Contacto'].forEach((texto) => {
      expect(screen.getByRole('link', { name: texto })).toBeInTheDocument()
    })
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
  })

  it('cliente (id_rol 1): ve "Mi perfil" y puede cerrar sesión', async () => {
    iniciarSesion(1)

    renderConRuta(<Navbar />, '/home', '/home')

    expect(screen.getByRole('link', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(localStorage.getItem('usuarioActual')).toBeNull()
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('administrador (id_rol 2): ve el menú de admin y no ve el carrito', () => {
    iniciarSesion(2)

    renderConRuta(<Navbar />, '/home', '/home')

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'Reportes' })).toHaveAttribute('href', '/reportes')
    expect(screen.getByRole('link', { name: 'Blogs' })).toHaveAttribute('href', '/gestionBlogs')
    expect(screen.getByRole('link', { name: 'Tienda' })).toHaveAttribute('href', '/home')
    expect(screen.queryByRole('button', { name: /Carrito/ })).not.toBeInTheDocument()
  })

  it('vendedor (id_rol 3): solo ve Productos, Órdenes y Mi perfil, sin carrito', () => {
    iniciarSesion(3)

    renderConRuta(<Navbar />, '/home', '/home')

    expect(screen.getByRole('link', { name: 'Productos' })).toHaveAttribute('href', '/inventario')
    expect(screen.getByRole('link', { name: 'Órdenes' })).toHaveAttribute('href', '/adminOrdenes')
    expect(screen.getByRole('link', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Carrito/ })).not.toBeInTheDocument()
  })
})