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
  id_producto: 1, codigo_producto: 'ENL-001', nombre: 'Salsa de Tomate', precio: 1000,
  stock: 60, id_categoria: 2,
}

const abrir = async (respuestaPut) => {
  categoriasApi.listar.mockResolvedValue([{ id_categoria: 2, nombre_categoria: 'Enlatados' }])
  apiFetch.mockImplementation((url, o) =>
    Promise.resolve(o?.method === 'PUT' ? respuestaPut : respuesta([producto])),
  )
  renderConRuta(<ModificarProducto />, '/modificarProducto/1', '/modificarProducto/:id')
  await waitFor(() => expect(screen.getByLabelText('Código *')).toHaveValue('ENL-001'))
}

it('edita el producto y lo guarda', async () => {
  const user = userEvent.setup()
  const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
  await abrir(respuesta({}))

  const nombre = screen.getByLabelText('Nombre *')
  await user.clear(nombre)
  await user.type(nombre, 'Salsa x6')
  await user.click(screen.getByRole('button', { name: 'Modificar Producto' }))

  await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/inventario'))
  expect(alerta).toHaveBeenCalledWith('El producto se actualizó correctamente')
  const put = apiFetch.mock.calls.find(([, o]) => o?.method === 'PUT')
  expect(JSON.parse(put[1].body)).toMatchObject({ nombre: 'Salsa x6', precio: 1000 })
})

it('muestra el error del backend', async () => {
  const user = userEvent.setup()
  const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
  await abrir(respuesta({ error: 'Código duplicado' }, false, 400))

  await user.click(screen.getByRole('button', { name: 'Modificar Producto' }))

  await waitFor(() => expect(alerta).toHaveBeenCalledWith('No se pudo guardar: Código duplicado'))
})