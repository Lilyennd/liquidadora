import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ModificarBlog from '../views/modificarBlog'
import { apiFetch, blogsApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  blogsApi: { actualizar: vi.fn() },
}))

const blogDetalle = {
  id_blog: 1,
  titulo: 'Cómo ahorrar en la despensa',
  descripcion_corta: 'Tips para comprar mejor',
  detalle: { descripcion_larga: '<p>Contenido original</p>' },
  imagen: 'blogs/ahorro.jpeg',
}

describe('Vista Modificar Blog (Admin)', () => {
  it('carga el blog del id de la URL, permite editarlo y guardarlo', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    apiFetch.mockImplementation((url) =>
      Promise.resolve(url === '/api/blogs/1' ? respuesta(blogDetalle) : respuesta([blogDetalle])),
    )
    blogsApi.actualizar.mockResolvedValue({})

    renderConRuta(<ModificarBlog />, '/modificarBlog?id=1', '/modificarBlog')

    const titulo = screen.getByLabelText('Título *')
    await waitFor(() => expect(titulo).toHaveValue('Cómo ahorrar en la despensa'))
    expect(screen.getByLabelText('Resumen (Descripción corta) *')).toHaveValue('Tips para comprar mejor')
    expect(screen.getByLabelText('Contenido completo')).toHaveValue('Contenido original')

    await user.clear(titulo)
    await user.type(titulo, 'Cómo ahorrar en el supermercado')
    await user.click(screen.getByRole('button', { name: 'Modificar Blog' }))

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/gestionBlogs'))
    expect(alerta).toHaveBeenCalledWith('El blog se actualizó correctamente')
    expect(blogsApi.actualizar).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({
        titulo: 'Cómo ahorrar en el supermercado',
        descripcionCorta: 'Tips para comprar mejor',
        imagen: 'blogs/ahorro.jpeg',
        detalle: expect.objectContaining({ descripcionLarga: '<p>Contenido original</p>' }),
      }),
    )
  })

  it('muestra alerta si se intenta guardar sin seleccionar un blog', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    apiFetch.mockResolvedValue(respuesta([blogDetalle]))

    renderConRuta(<ModificarBlog />, '/modificarBlog', '/modificarBlog')
    await user.click(screen.getByRole('button', { name: 'Modificar Blog' }))

    expect(alerta).toHaveBeenCalledWith('Por favor, selecciona un blog primero.')
    expect(blogsApi.actualizar).not.toHaveBeenCalled()
  })

  it('muestra el error del backend si no se pudo guardar', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    apiFetch.mockImplementation((url) =>
      Promise.resolve(url === '/api/blogs/1' ? respuesta(blogDetalle) : respuesta([blogDetalle])),
    )
    blogsApi.actualizar.mockRejectedValue(new Error('No tienes permisos para esta acción'))

    renderConRuta(<ModificarBlog />, '/modificarBlog?id=1', '/modificarBlog')
    await waitFor(() => expect(screen.getByLabelText('Título *')).toHaveValue('Cómo ahorrar en la despensa'))
    await user.click(screen.getByRole('button', { name: 'Modificar Blog' }))

    await waitFor(() =>
      expect(alerta).toHaveBeenCalledWith('Hubo un problema al guardar: No tienes permisos para esta acción'),
    )
  })
})