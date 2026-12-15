import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Inventario from '../views/inventario'
import { apiFetch, productosApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  productosApi: { eliminar: vi.fn() },
}))

const productos = [
  { id_producto: 1, codigo_producto: 'DES-001', nombre: 'Masa Prepizza', precio: 1000, precio_original: 1500, stock: 30, stock_critico: 8, nombre_categoria: 'Despensa' },
  { id_producto: 2, codigo_producto: 'HUE-001', nombre: 'Bandeja de 30 Huevos', precio: 5000, precio_original: null, stock: 2, stock_critico: 8, nombre_categoria: 'Huevos' },
]

const iniciarSesion = (id_rol) =>
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 9, id_rol }))

describe('Vista Inventario', () => {
  it('admin: lista con stock y crítico, y enlaza a modificar y a nuevo producto', async () => {
    iniciarSesion(2)
    apiFetch.mockResolvedValue(respuesta(productos))

    renderConRuta(<Inventario />, '/inventario', '/inventario')

    expect(await screen.findByRole('heading', { name: 'Masa Prepizza' })).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/productos')
    expect(screen.getByText('Stock: 30')).toBeInTheDocument()
    expect(screen.getByText('Stock: 2 (crítico)')).toBeInTheDocument()
    expect(screen.getByText('Código: HUE-001')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Modificar' })[0]).toHaveAttribute('href', '/modificarProducto/1')
    expect(screen.getByRole('link', { name: 'Agregar nuevo producto' })).toHaveAttribute('href', '/nuevoProducto')
  })

  it('vendedor: solo consulta, sin modificar, eliminar ni agregar', async () => {
    iniciarSesion(3)
    apiFetch.mockResolvedValue(respuesta(productos))

    renderConRuta(<Inventario />, '/inventario', '/inventario')

    await screen.findByRole('heading', { name: 'Masa Prepizza' })
    expect(screen.queryByRole('link', { name: 'Modificar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Agregar nuevo producto' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Ver detalle' })[0]).toHaveAttribute('href', '/producto/1')
  })

  it('busca por nombre, código u origen y avisa cuando no hay resultados', async () => {
    const user = userEvent.setup()
    iniciarSesion(2)
    apiFetch.mockResolvedValue(respuesta(productos))

    renderConRuta(<Inventario />, '/inventario', '/inventario')
    await screen.findByRole('heading', { name: 'Masa Prepizza' })

    await user.type(screen.getByLabelText('Buscar en inventario'), 'HUE-001')
    expect(screen.queryByRole('heading', { name: 'Masa Prepizza' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bandeja de 30 Huevos' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Buscar en inventario'))
    await user.type(screen.getByLabelText('Buscar en inventario'), 'zzz')
    expect(screen.getByText('No se encontraron productos en inventario para "zzz".')).toBeInTheDocument()
  })

  it('admin: elimina (desactiva) un producto tras confirmar', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    iniciarSesion(2)
    apiFetch.mockResolvedValue(respuesta(productos))
    productosApi.eliminar.mockResolvedValue(null)

    renderConRuta(<Inventario />, '/inventario', '/inventario')
    await screen.findByRole('heading', { name: 'Masa Prepizza' })
    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])

    await waitFor(() => expect(productosApi.eliminar).toHaveBeenCalledWith(1))
    expect(alerta).toHaveBeenCalledWith('Producto eliminado correctamente.')
  })
})