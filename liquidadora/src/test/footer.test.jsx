import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import Footer from '../views/Footer'
import { renderConRuta } from './utils'

const iniciarSesion = (id_rol) =>
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 5, id_rol }))

describe('Componente Footer', () => {
  it('visitante: muestra la marca, la navegación, la dirección, los horarios y las redes', () => {
    renderConRuta(<Footer />, '/home', '/home')

    expect(screen.getByRole('heading', { name: 'Liquidadora Abarrotes Lorben' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Productos' })).toHaveAttribute('href', '/productos')
    expect(screen.getByRole('link', { name: 'Contacto' })).toHaveAttribute('href', '/contacto')
    expect(screen.getByRole('link', { name: 'Blogs' })).toHaveAttribute('href', '/blogs')
    expect(screen.getByRole('link', { name: 'Registro Usuario' })).toHaveAttribute('href', '/registroUsuario')
    expect(screen.getByRole('link', { name: 'Iniciar Sesión' })).toHaveAttribute('href', '/login')

    expect(screen.getByText('Froilán Lagos Sepúlveda 1384, La Florida')).toBeInTheDocument()
    expect(screen.getByText('Lunes a Viernes:')).toBeInTheDocument()
    expect(screen.getByText('Sábado:')).toBeInTheDocument()
    expect(screen.getByText(/© 2026 Liquidadora Abarrotes Lorben/)).toBeInTheDocument()

    const instagram = screen.getByRole('link', { name: 'Instagram' })
    expect(instagram).toHaveAttribute('target', '_blank')
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Facebook' })).toBeInTheDocument()
  })

  it('cliente con sesión: no ve "Registro Usuario" ni "Iniciar Sesión"', () => {
    iniciarSesion(1)

    renderConRuta(<Footer />, '/home', '/home')

    expect(screen.getByRole('link', { name: 'Productos' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Registro Usuario' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Iniciar Sesión' })).not.toBeInTheDocument()
  })

  it.each([[2, 'administrador'], [3, 'vendedor']])('%i (%s): versión reducida, sin enlaces de la tienda', (id_rol) => {
    iniciarSesion(id_rol)

    renderConRuta(<Footer />, '/home', '/home')

    expect(screen.queryByRole('link', { name: 'Productos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Blogs' })).not.toBeInTheDocument()
    expect(screen.getByText('Froilán Lagos Sepúlveda 1384, La Florida')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Instagram' })).toBeInTheDocument()
  })
})