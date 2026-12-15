import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NuevoProducto from '../views/nuevoProducto'
import { apiFetch, categoriasApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  categoriasApi: { listar: vi.fn() },
}))

const abrir = async (respuestaPost = respuesta({ id_producto: 20 }, true, 201)) => {
  categoriasApi.listar.mockResolvedValue([{ id_categoria: 2, nombre_categoria: 'Enlatados' }])
  apiFetch.mockResolvedValue(respuestaPost)
  renderConRuta(<NuevoProducto />, '/nuevoProducto', '/nuevoProducto')
  await screen.findByRole('option', { name: 'Enlatados' })

  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Código *'), 'ENL-010')
  await user.type(screen.getByLabelText('Nombre *'), 'Atún')
  await user.type(screen.getByLabelText(/Precio de liquidación/), '1890')
  await user.selectOptions(screen.getByLabelText('Categoría *'), '2')
  await user.type(screen.getByLabelText('Stock *'), '40')
  await user.click(screen.getByRole('button', { name: 'Guardar producto' }))
}

it('crea el producto y redirige al inventario', async () => {
  const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
  await abrir()

  await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/inventario'))
  expect(alerta).toHaveBeenCalledWith('¡Producto creado con éxito!')
  expect(JSON.parse(apiFetch.mock.calls[0][1].body)).toMatchObject({
    codigo_producto: 'ENL-010', precio: 1890, id_categoria: 2, stock: 40,
  })
})

it('muestra el error del backend', async () => {
  const alerta = vi.spyOn(globalThis, 'alert').mockImplementation(() => {})
  await abrir(respuesta({ error: 'Código duplicado' }, false, 400))

  await waitFor(() => expect(alerta).toHaveBeenCalledWith('Error al crear: Código duplicado'))
})