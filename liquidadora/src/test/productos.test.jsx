import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Productos from '../views/productos'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const productos = [
  { id_producto: 1, codigo_producto: 'DES-001', nombre: 'Masa Prepizza', descripcion: 'Base lista para hornear', precio: 1000, precio_original: 1500, en_oferta: true, stock: 30, stock_critico: 8, nombre_categoria: 'Despensa' },
  { id_producto: 2, codigo_producto: 'BEB-001', nombre: 'Vino Casillero del Diablo', descripcion: 'Tinto', precio: 10000, precio_original: null, en_oferta: false, stock: 1, stock_critico: 0, nombre_categoria: 'Bebidas' },
  { id_producto: 3, codigo_producto: 'HUE-001', nombre: 'Bandeja de 30 Huevos', descripcion: 'Huevos frescos', precio: 5000, precio_original: null, en_oferta: false, stock: 0, stock_critico: 0, nombre_categoria: 'Huevos' },
]

describe('Vista Productos (Cliente)', () => {
  it('lista los productos, muestra el descuento y agrega al carrito respetando el stock', async () => {
    apiFetch.mockResolvedValue(respuesta(productos))

    renderConRuta(<Productos />, '/productos')

    expect(await screen.findByRole('heading', { name: 'Masa Prepizza' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bandeja de 30 Huevos' })).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/productos')
    expect(screen.getAllByText(/^-\d+%$/)).toHaveLength(1)
    expect(screen.getByText('-33%')).toBeInTheDocument()
    expect(screen.getByText('Agotado')).toBeInTheDocument()

    const botones = screen.getAllByRole('button', { name: 'Agregar' })
    expect(botones[2]).toBeDisabled()

    await userEvent.click(botones[0])
    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([
      { nombre: 'Masa Prepizza', precio: 1000, id_producto: 1 },
    ])

    await userEvent.click(botones[1])
    await waitFor(() => expect(botones[1]).toBeDisabled())
  })

  it('filtra por texto y avisa cuando no hay coincidencias', async () => {
    const user = userEvent.setup()
    apiFetch.mockResolvedValue(respuesta(productos))

    renderConRuta(<Productos />, '/productos')
    await screen.findByRole('heading', { name: 'Masa Prepizza' })

    await user.type(screen.getByLabelText('Buscar productos'), 'huevos')
    expect(screen.queryByRole('heading', { name: 'Masa Prepizza' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bandeja de 30 Huevos' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Buscar productos'))
    await user.type(screen.getByLabelText('Buscar productos'), 'zzz')
    expect(screen.getByText('No encontramos productos que coincidan con "zzz".')).toBeInTheDocument()
  })

  it('avisa cuando no se pudieron cargar los productos', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockRejectedValue(new Error('sin conexión'))

    renderConRuta(<Productos />, '/productos')

    expect(await screen.findByText(/No se pudieron cargar los productos/)).toBeInTheDocument()
  })
})