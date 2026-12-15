import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import DetalleProducto from '../views/detalleProducto'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const producto = {
  id_producto: 1, codigo_producto: 'DES-001', nombre: 'Masa Prepizza',
  descripcion: 'Base lista para hornear', precio: 1000, precio_original: 1500, en_oferta: true,
  stock: 30, stock_critico: 8, fecha_vencimiento: '2027-02-20', nombre_categoria: 'Despensa',
  imagen_principal: 'masa-prepizza.jpeg',
}

const abrir = () => renderConRuta(<DetalleProducto />, '/producto/1', '/producto/:id')

describe('Vista Detalle de Producto', () => {
  it('muestra el producto con su descuento, vencimiento y stock, y lo agrega al carrito', async () => {
    apiFetch.mockResolvedValue(respuesta(producto))

    abrir()

    expect(await screen.findByRole('heading', { level: 1, name: 'Masa Prepizza' })).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/productos/1')
    expect(screen.getByText(/^\$1\.?000$/)).toBeInTheDocument()
    expect(screen.getByText(/^\$1\.?500$/)).toBeInTheDocument()
    expect(screen.getByText('-33%')).toBeInTheDocument()
    expect(screen.getByText('Despensa')).toBeInTheDocument()
    expect(screen.getByText('Código:').closest('li')).toHaveTextContent('DES-001')
    expect(screen.getByText('Vence:').closest('li')).toHaveTextContent(/2027/)
    expect(screen.getByText('30 unidades')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([
      { nombre: 'Masa Prepizza', precio: 1000, id_producto: 1 },
    ])
  })

  it('sin stock deshabilita el botón', async () => {
    apiFetch.mockResolvedValue(respuesta({ ...producto, stock: 0 }))

    abrir()

    expect(await screen.findByRole('button', { name: 'Sin stock' })).toBeDisabled()
  })

  it('admin y vendedor solo consultan: no ven el botón de compra y vuelven al inventario', async () => {
    localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 9, id_rol: 3 }))
    apiFetch.mockResolvedValue(respuesta(producto))

    abrir()

    await screen.findByRole('heading', { level: 1, name: 'Masa Prepizza' })
    expect(screen.queryByRole('button', { name: 'Agregar al carrito' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver a productos/ })).toHaveAttribute('href', '/inventario')
  })

  it('muestra el error cuando el producto no existe', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockResolvedValue(respuesta({ error: 'Producto no encontrado' }, false, 404))

    abrir()

    expect(await screen.findByRole('heading', { level: 1, name: 'Error al cargar el producto' })).toBeInTheDocument()
  })
})