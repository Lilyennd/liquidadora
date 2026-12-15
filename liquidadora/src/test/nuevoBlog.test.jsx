import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NuevoBlog from '../views/nuevoBlog'
import { blogsApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, blogsApi: { crear: vi.fn() } }))

describe('Vista Nuevo Blog (Admin)', () => {
  it('valida los obligatorios y crea el blog con su contenido en HTML', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    blogsApi.crear.mockResolvedValue({ id_blog: 10 })

    renderConRuta(<NuevoBlog />, '/nuevoBlog', '/nuevoBlog')

    await user.click(screen.getByRole('button', { name: 'Guardar blog' }))
    expect(alerta).toHaveBeenCalledWith('El título del blog es obligatorio.')

    await user.type(screen.getByLabelText('Título del Blog *'), 'Cómo ahorrar en la despensa')
    await user.click(screen.getByRole('button', { name: 'Guardar blog' }))
    expect(alerta).toHaveBeenCalledWith('El resumen (descripción corta) es obligatorio.')
    expect(blogsApi.crear).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Resumen (Descripción corta) *'), 'Tips para comprar mejor')
    await user.type(screen.getByLabelText('Contenido completo'), 'Primer párrafo\nSegundo párrafo')
    await user.click(screen.getByRole('button', { name: 'Guardar blog' }))

    await waitFor(() => expect(blogsApi.crear).toHaveBeenCalledTimes(1))
    const html = '<p>Primer párrafo</p><p>Segundo párrafo</p>'
    expect(blogsApi.crear).toHaveBeenCalledWith({
      titulo: 'Cómo ahorrar en la despensa',
      descripcionCorta: 'Tips para comprar mejor',
      descripcion_corta: 'Tips para comprar mejor',
      imagen: null,
      detalle: { descripcionLarga: html, descripcion_larga: html },
    })
    expect(alerta).toHaveBeenCalledWith('¡Blog creado con éxito!')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/gestionBlogs')
  })

  it('si el contenido completo está vacío usa el resumen como contenido', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    blogsApi.crear.mockResolvedValue({})

    renderConRuta(<NuevoBlog />, '/nuevoBlog', '/nuevoBlog')
    await user.type(screen.getByLabelText('Título del Blog *'), 'Ofertas de la semana')
    await user.type(screen.getByLabelText('Resumen (Descripción corta) *'), 'Lo que llegó a la bodega')
    await user.click(screen.getByRole('button', { name: 'Guardar blog' }))

    await waitFor(() => expect(blogsApi.crear).toHaveBeenCalled())
    expect(blogsApi.crear.mock.calls[0][0].detalle.descripcionLarga).toBe('<p>Lo que llegó a la bodega</p>')
  })

  it('muestra el error cuando el backend rechaza el blog', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    blogsApi.crear.mockRejectedValue(new Error('No tienes permisos para esta acción'))

    renderConRuta(<NuevoBlog />, '/nuevoBlog', '/nuevoBlog')
    await user.type(screen.getByLabelText('Título del Blog *'), 'Prueba')
    await user.type(screen.getByLabelText('Resumen (Descripción corta) *'), 'Resumen')
    await user.click(screen.getByRole('button', { name: 'Guardar blog' }))

    await waitFor(() => expect(alerta).toHaveBeenCalledWith('Error al crear: No tienes permisos para esta acción'))
  })
})