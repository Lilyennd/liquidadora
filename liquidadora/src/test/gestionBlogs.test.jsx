import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GestionBlogs from '../views/gestionBlogs'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', async () => {
  const real = await vi.importActual('../services/api')
  return { ...real, urlImagen: (img) => img, apiFetch: vi.fn(real.apiFetch) }
})

const blogsMock = [
  { id_blog: 1, titulo: 'Cómo ahorrar en la despensa', descripcion_corta: 'Tips para comprar mejor', imagen: 'blogs/ahorro.jpeg' },
  { id_blog: 2, titulo: 'Conservar bien los congelados', descripcion_corta: 'Cadena de frío en casa', imagen: null },
]

describe('Vista Gestión de Blogs (Admin)', () => {
  it('lista los blogs, enlaza a crear y modificar, y elimina un blog', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    apiFetch.mockImplementation((url, opciones) =>
      Promise.resolve(opciones?.method === 'DELETE' ? respuesta({}) : respuesta(blogsMock)),
    )

    renderConRuta(<GestionBlogs />, '/gestionBlogs', '/gestionBlogs')

    expect(await screen.findByText('Cómo ahorrar en la despensa')).toBeInTheDocument()
    expect(screen.getByText('Conservar bien los congelados')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Agregar Nuevo Blog' })).toHaveAttribute('href', '/nuevoBlog')

    const modificar = screen.getAllByRole('link', { name: 'Modificar' })
    expect(modificar[0]).toHaveAttribute('href', '/modificarBlog?id=1')
    expect(modificar[1]).toHaveAttribute('href', '/modificarBlog?id=2')

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/api/blogs/1', { method: 'DELETE' }))
    expect(alerta).toHaveBeenCalledWith('Blog eliminado correctamente.')
  })

  it('muestra un mensaje cuando no hay blogs publicados', async () => {
    apiFetch.mockResolvedValue(respuesta([]))

    renderConRuta(<GestionBlogs />, '/gestionBlogs', '/gestionBlogs')

    expect(await screen.findByText('No hay blogs publicados actualmente.')).toBeInTheDocument()
  })

  it('con el backend real: responde sin error (con blogs o con la lista vacía)', async () => {
    const real = await vi.importActual('../services/api')
    apiFetch.mockImplementation(real.apiFetch)

    renderConRuta(<GestionBlogs />, '/gestionBlogs', '/gestionBlogs')

    await waitFor(
      () =>
        expect(
          screen.queryByText('No hay blogs publicados actualmente.') || screen.queryAllByRole('link', { name: 'Modificar' })[0],
        ).toBeTruthy(),
      { timeout: 8000 },
    )
    expect(screen.queryByText('No se pudieron cargar los blogs.')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Agregar Nuevo Blog' })).toHaveAttribute('href', '/nuevoBlog')
  }, 15000)
})