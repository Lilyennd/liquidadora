import { describe, it, expect, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import Categorias from '../views/categorias'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const categorias = [
  { id_categoria: 1, nombre_categoria: 'Congelados' },
  { id_categoria: 2, nombre_categoria: 'Huevos' },
  { id_categoria: 3, nombre_categoria: 'Panadería' },
]
const productos = [
  { id_producto: 10, nombre: 'Bandeja de 15 Huevos', precio: 2500, id_categoria: 2, stock: 40, stock_critico: 10 },
  { id_producto: 20, nombre: 'Verduras Congeladas 1 kg', precio: 1990, id_categoria: 1, stock: 12, stock_critico: 3 },
]

const simularApi = () =>
  apiFetch.mockImplementation((url) => Promise.resolve(respuesta(url.includes('categorias') ? categorias : productos)))

describe('Vista Categorías (Cliente)', () => {
  it('muestra las tarjetas de categoría y los productos de cada una', async () => {
    simularApi()

    renderConRuta(<Categorias />, '/categorias')

    expect(await screen.findByText('Bandeja de 15 Huevos')).toBeInTheDocument()

    const seccionHuevos = screen.getByRole('heading', { level: 2, name: /Huevos/ }).parentElement
    expect(within(seccionHuevos).getByText('Bandeja de 15 Huevos')).toBeInTheDocument()
    expect(within(seccionHuevos).queryByText('Verduras Congeladas 1 kg')).not.toBeInTheDocument()

    const seccionPanaderia = screen.getByRole('heading', { level: 2, name: /Panadería/ }).parentElement
    expect(within(seccionPanaderia).getByText('No hay productos en esta categoría.')).toBeInTheDocument()
  })

  it('con una categoría seleccionada muestra solo esa y un enlace para ver todas', async () => {
    simularApi()

    renderConRuta(<Categorias />, '/categorias/2', '/categorias/:id')

    expect(await screen.findByText('Bandeja de 15 Huevos')).toBeInTheDocument()
    expect(screen.queryByText('Verduras Congeladas 1 kg')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todas las categorías' })).toHaveAttribute('href', '/categorias')
  })

  it('avisa cuando la categoría no existe', async () => {
    simularApi()

    renderConRuta(<Categorias />, '/categorias/99', '/categorias/:id')

    expect(await screen.findByText('La categoría no existe.')).toBeInTheDocument()
  })

  it('avisa cuando falla la carga', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockRejectedValue(new Error('sin conexión'))

    renderConRuta(<Categorias />, '/categorias')

    expect(await screen.findByText('No se pudieron cargar las categorías.')).toBeInTheDocument()
  })
})