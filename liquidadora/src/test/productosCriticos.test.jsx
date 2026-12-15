import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import ProductosCriticos from '../views/productosCriticos'
import { productosApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, productosApi: { criticos: vi.fn() } }))

describe('Vista Productos Críticos', () => {
  it('lista los productos con stock bajo y enlaza a reponerlos', async () => {
    productosApi.criticos.mockResolvedValue([
      { id_producto: 1, codigo_producto: 'ENL-001', nombre: 'Salsa de Tomate Tottus Pack x4', nombre_categoria: 'Enlatados y conservas', stock: 2, stock_critico: 5 },
    ])

    renderConRuta(<ProductosCriticos />, '/productosCriticos', '/productosCriticos')

    expect(await screen.findByText('Salsa de Tomate Tottus Pack x4')).toBeInTheDocument()
    expect(screen.getByText('ENL-001')).toBeInTheDocument()
    expect(screen.getByText('Enlatados y conservas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reponer' })).toHaveAttribute('href', '/modificarProducto/1')
  })

  it('muestra un mensaje si no hay productos críticos', async () => {
    productosApi.criticos.mockResolvedValue([])

    renderConRuta(<ProductosCriticos />, '/productosCriticos', '/productosCriticos')

    expect(await screen.findByText('No hay productos con stock crítico.')).toBeInTheDocument()
  })

  it('muestra el error cuando el backend rechaza la petición', async () => {
    productosApi.criticos.mockRejectedValue(new Error('No tienes permisos para esta acción'))

    renderConRuta(<ProductosCriticos />, '/productosCriticos', '/productosCriticos')

    expect(await screen.findByText(/No se pudo cargar el listado: No tienes permisos para esta acción/)).toBeInTheDocument()
  })
})