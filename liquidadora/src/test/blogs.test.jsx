import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import Blogs, { rutaImagenBlog } from '../views/blogs'
import { API_URL, apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', async () => {
  const real = await vi.importActual('../services/api')
  return { ...real, urlImagen: (img) => img, apiFetch: vi.fn(real.apiFetch) }
})

const blogs = [
  { id_blog: 1, titulo: 'Cómo ahorrar en la despensa', descripcion_corta: 'Tips para comprar mejor', imagen: 'blogs/ahorro.jpeg' },
  { id_blog: 2, titulo: 'Conservar bien los congelados', descripcion_corta: 'Cadena de frío en casa', imagen: null },
]

describe('Vista Blogs (Cliente)', () => {
  it('carga los blogs y enlaza cada uno a su detalle', async () => {
    apiFetch.mockResolvedValueOnce(respuesta(blogs))

    renderConRuta(<Blogs />, '/blogs')

    expect(screen.getByText('Cargando blogs...')).toBeInTheDocument()
    expect(await screen.findByText('Cómo ahorrar en la despensa')).toBeInTheDocument()
    expect(screen.getByText('Conservar bien los congelados')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/blogs')

    const enlaces = screen.getAllByRole('link', { name: 'Detalles' })
    expect(enlaces[0]).toHaveAttribute('href', '/blog/1')
    expect(enlaces[1]).toHaveAttribute('href', '/blog/2')
  })

  it('avisa cuando no hay blogs y cuando falla la carga', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockResolvedValueOnce(respuesta([]))
    const { unmount } = renderConRuta(<Blogs />, '/blogs')
    expect(await screen.findByText('Aún no hay blogs publicados.')).toBeInTheDocument()
    unmount()

    apiFetch.mockResolvedValueOnce(respuesta({}, false, 500))
    renderConRuta(<Blogs />, '/blogs')
    expect(await screen.findByText('No se pudieron cargar los blogs.')).toBeInTheDocument()
  })

  it('con el backend real: responde sin error (con blogs o con la lista vacía)', async () => {
    const real = await vi.importActual('../services/api')
    apiFetch.mockImplementation(real.apiFetch)

    renderConRuta(<Blogs />, '/blogs')

    await waitFor(
      () => expect(screen.queryByText('Cargando blogs...')).not.toBeInTheDocument(),
      { timeout: 8000 },
    )
    expect(screen.queryByText('No se pudieron cargar los blogs.')).not.toBeInTheDocument()
  }, 15000)
})

describe('rutaImagenBlog', () => {
  it('arma la ruta de las fotos del front, las subidas al backend y la imagen por defecto', () => {
    expect(rutaImagenBlog(null)).toBe('/img/fondoaz.jpg')
    expect(rutaImagenBlog('blogs/ahorro.jpeg')).toBe('/img/blogs/ahorro.jpeg')
    expect(rutaImagenBlog('/uploads/blogs/abc.jpg')).toBe(API_URL + '/api/v1/uploads/blogs/abc.jpg')
    expect(rutaImagenBlog('https://sitio.cl/foto.jpg')).toBe('https://sitio.cl/foto.jpg')
  })
})