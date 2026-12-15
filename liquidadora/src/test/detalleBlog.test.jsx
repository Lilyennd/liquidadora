import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import DetalleBlog from '../views/detalleBlog'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', async () => {
  const real = await vi.importActual('../services/api')
  return { ...real, urlImagen: (img) => img, apiFetch: vi.fn() }
})

const blog = {
  id_blog: 3,
  titulo: 'Cómo ahorrar en la despensa',
  descripcion_corta: 'Tips para comprar mejor',
  descripcion_larga: '<p>Contenido completo del artículo</p>',
  fecha_publicacion: '2026-03-15T12:00:00',
  imagen: 'blogs/ahorro.jpeg',
}

const abrir = () => renderConRuta(<DetalleBlog />, '/blog/3', '/blog/:id')

describe('Vista Detalle de Blog', () => {
  it('pide el blog según el id de la URL y muestra su contenido', async () => {
    apiFetch.mockResolvedValue(respuesta(blog))

    abrir()

    expect(await screen.findByRole('heading', { level: 1, name: 'Cómo ahorrar en la despensa' })).toBeInTheDocument()
    expect(screen.getByText('Tips para comprar mejor')).toBeInTheDocument()
    expect(screen.getByText('Contenido completo del artículo')).toBeInTheDocument()
    expect(screen.getByText(/Publicado el .*2026/)).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/blogs/3')
    expect(screen.getByRole('link', { name: /Volver a Blogs/ })).toHaveAttribute('href', '/blogs')
  })

  it('lee el contenido cuando viene dentro de "detalle", como lo entrega el backend', async () => {
    apiFetch.mockResolvedValue(respuesta({
      ...blog, descripcion_larga: undefined, detalle: { descripcion_larga: '<p>Contenido desde el detalle</p>' },
    }))

    abrir()

    expect(await screen.findByText('Contenido desde el detalle')).toBeInTheDocument()
  })

  it('muestra el error cuando el artículo no existe', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockResolvedValue(respuesta({ error: 'Blog no encontrado' }, false, 400))

    abrir()

    expect(await screen.findByRole('heading', { level: 1, name: 'Error al cargar el blog' })).toBeInTheDocument()
    expect(screen.getByText('El artículo solicitado no existe o no se pudo cargar.')).toBeInTheDocument()
  })
})