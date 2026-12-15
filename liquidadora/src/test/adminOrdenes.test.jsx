import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminOrdenes from '../views/adminOrdenes'
import { ordenesApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  ordenesApi: { listar: vi.fn(), cambiarEstado: vi.fn() },
}))

const ordenes = [
  { id_orden: 1, numero_orden: '20261214-4F2A1', estado: 'Pagada', nombre_cliente: 'Carlos', apellidos_cliente: 'Muñoz', fecha_orden: '2026-12-14T12:00:00', total: 5000 },
  { id_orden: 2, numero_orden: '20261213-9B7C2', estado: 'Pendiente', nombre_cliente: 'Ana', apellidos_cliente: 'Pérez', fecha_orden: '2026-12-13T10:00:00', total: 2500 },
]

describe('Vista Órdenes del administrador', () => {
  it('lista las órdenes, filtra por estado y por texto, y cambia el estado', async () => {
    const user = userEvent.setup()
    ordenesApi.listar.mockResolvedValue(ordenes)
    ordenesApi.cambiarEstado.mockResolvedValue({ ...ordenes[1], estado: 'Procesando' })

    renderConRuta(<AdminOrdenes />, '/adminOrdenes', '/adminOrdenes')

    expect(await screen.findByText('20261214-4F2A1')).toBeInTheDocument()
    expect(screen.getByText('20261213-9B7C2')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Ver boleta' })[0]).toHaveAttribute('href', '/boleta/1')

    await user.selectOptions(screen.getByLabelText('Estado de orden 20261213-9B7C2'), 'Procesando')
    expect(ordenesApi.cambiarEstado).toHaveBeenCalledWith(2, 'Procesando')
    expect(await screen.findByText('Estado de la orden actualizado a "Procesando".')).toBeInTheDocument()

    const filtroEstado = screen.getByLabelText('Filtrar por estado')
    await user.selectOptions(filtroEstado, 'Pagada')
    expect(screen.getByText('20261214-4F2A1')).toBeInTheDocument()
    expect(screen.queryByText('20261213-9B7C2')).not.toBeInTheDocument()

    fireEvent.change(filtroEstado, { target: { value: '' } })
    await user.type(screen.getByRole('textbox'), 'ana')
    expect(screen.getByText('20261213-9B7C2')).toBeInTheDocument()
    expect(screen.queryByText('20261214-4F2A1')).not.toBeInTheDocument()
  })

  it('muestra el error del backend si no se pudo cambiar el estado', async () => {
    const user = userEvent.setup()
    ordenesApi.listar.mockResolvedValue(ordenes)
    ordenesApi.cambiarEstado.mockRejectedValue(new Error('Stock insuficiente de Masa Prepizza'))

    renderConRuta(<AdminOrdenes />, '/adminOrdenes', '/adminOrdenes')
    await screen.findByText('20261214-4F2A1')
    await user.selectOptions(screen.getByLabelText('Estado de orden 20261213-9B7C2'), 'Pagada')

    expect(await screen.findByText('Stock insuficiente de Masa Prepizza')).toBeInTheDocument()
  })

  it('vendedor: ve el estado como etiqueta de solo lectura, sin selector', async () => {
    localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 4, id_rol: 3 }))
    ordenesApi.listar.mockResolvedValue(ordenes)

    renderConRuta(<AdminOrdenes />, '/adminOrdenes', '/adminOrdenes')

    const fila = (await screen.findByText('20261213-9B7C2')).closest('tr')
    expect(within(fila).getByText('Pendiente')).toBeInTheDocument()
    expect(screen.queryByLabelText('Estado de orden 20261213-9B7C2')).not.toBeInTheDocument()
  })

  it('muestra el error cuando no se pueden cargar las órdenes', async () => {
    ordenesApi.listar.mockRejectedValue(new Error('No tienes permisos para esta acción'))

    renderConRuta(<AdminOrdenes />, '/adminOrdenes', '/adminOrdenes')

    expect(await screen.findByText(/No se pudieron cargar las órdenes: No tienes permisos para esta acción/)).toBeInTheDocument()
  })
})