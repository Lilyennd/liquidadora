import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import Ofertas from '../views/ofertas'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const ofertas = [
  { id_producto: 1, nombre: 'Masa Prepizza', precio: 1000, precio_original: 1500, en_oferta: true, stock: 30, stock_critico: 8 },
  { id_producto: 8, nombre: 'Aceite de Oliva 500 ml', precio: 3000, precio_original: 4500, en_oferta: true, stock: 24, stock_critico: 6 },
]

describe('Vista Ofertas (Cliente)', () => {
  it('pide las ofertas al backend y las lista con su descuento', async () => {
    apiFetch.mockResolvedValue(respuesta(ofertas))

    renderConRuta(<Ofertas />, '/ofertas')

    expect(await screen.findByText('Masa Prepizza')).toBeInTheDocument()
    expect(screen.getByText('Aceite de Oliva 500 ml')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/productos/ofertas')
    expect(screen.getAllByText('-33%')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Agregar' })).toHaveLength(2)
  })

  it('avisa cuando no hay productos en oferta', async () => {
    apiFetch.mockResolvedValue(respuesta([]))

    renderConRuta(<Ofertas />, '/ofertas')

    expect(await screen.findByText('Por ahora no hay productos en oferta.')).toBeInTheDocument()
  })

  it('avisa cuando falla la carga', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockRejectedValue(new Error('sin conexión'))

    renderConRuta(<Ofertas />, '/ofertas')

    expect(await screen.findByText('No se pudieron cargar las ofertas.')).toBeInTheDocument()
  })
})