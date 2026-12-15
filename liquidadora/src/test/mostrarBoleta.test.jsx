import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ModificarProducto from '../views/modificarProducto'
import { apiFetch, categoriasApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  categoriasApi: { listar: vi.fn() },
}))

const producto = {
  id_producto: 1, codigo_producto: 'ENL-001', nombre: 'Salsa de Tomate Tottus Pack x4', descripcion: 'Pack de 4 salsas',
  precio: 1000, precio_original: 1600, en_oferta: true, stock: 60, stock_critico: 10,
  fecha_vencimiento: '2027-05-30', id_categoria: 2, imagen_principal: 'salsa-tomate-tottus.jpeg',
}

const configurar = (respuestaPut = respuesta({})) => {
  categoriasApi.listar.mockResolvedValue([{ id_categoria: 2, nombre_categoria: 'Enlatados y conservas' }])
  apiFetch.mockImplementation((url, opciones) =>
    Promise.resolve(opciones?.method === 'PUT' ? respuestaPut : respuesta([producto])),
  )
}

describe('Vista Modificar Producto', () => {
  it('carga el producto del id de la URL, lo edita y envía todos los campos que exige el backend', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    configurar()

    renderConRuta(<ModificarProducto />, '/modificarProducto/1', '/modificarProducto/:id')

    const nombre = await screen.findByLabelText('Nombre *')
    await waitFor(() => expect(nombre).toHaveValue('Salsa de Tomate Tottus Pack x4'))
    expect(screen.getByLabelText('Código *')).toHaveValue('ENL-001')

    await user.clear(nombre)
    await user.type(nombre, 'Salsa de Tomate Tottus Pack x6')
    await user.click(screen.getByRole('button', { name: 'Modificar Producto' }))

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/inventario'))
    expect(alerta).toHaveBeenCalledWith('El producto se actualizó correctamente')

    const put = apiFetch.mock.calls.find(([, o]) => o?.method === 'PUT')
    expect(put[0]).toBe('/api/productos/1')
    expect(JSON.parse(put[1].body)).toMatchObject({
      codigo_producto: 'ENL-001', nombre: 'Salsa de Tomate Tottus Pack x6', precio: 1000,
      precio_original: 1600, en_oferta: true, stock: 60, id_categoria: 2,
      fecha_vencimiento: '2027-05-30', imagen_principal: 'salsa-tomate-tottus.jpeg',
    })
  })

  it('muestra el error del backend cuando no se puede guardar', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    configurar(respuesta({ error: 'Ya existe otro producto con ese código' }, false, 400))

    renderConRuta(<ModificarProducto />, '/modificarProducto/1', '/modificarProducto/:id')
    await waitFor(() => expect(screen.getByLabelText('Código *')).toHaveValue('ENL-001'))
    await user.click(screen.getByRole('button', { name: 'Modificar Producto' }))

    await waitFor(() => expect(alerta).toHaveBeenCalledWith('No se pudo guardar: Ya existe otro producto con ese código'))
    expect(screen.queryByTestId('ubicacion')).not.toBeInTheDocument()
  })

  it('pide seleccionar un producto antes de guardar', async () => {
    const user = userEvent.setup()
    const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
    configurar()

    renderConRuta(<ModificarProducto />, '/modificarProducto', '/modificarProducto')
    await user.click(screen.getByRole('button', { name: 'Modificar Producto' }))

    expect(alerta).toHaveBeenCalledWith('Por favor, selecciona un producto primero.')
    expect(apiFetch.mock.calls.some(([, o]) => o?.method === 'PUT')).toBe(false)
  })
})