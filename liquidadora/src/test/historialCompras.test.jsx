import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import HistorialCompras from '../views/historialCompras'
import { ordenesApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, ordenesApi: { listar: vi.fn() } }))

describe('Vista Historial de Compras', () => {
  it('pide las órdenes del usuario de la URL y enlaza cada una a su boleta', async () => {
    ordenesApi.listar.mockResolvedValue([
      { id_orden: 7, numero_orden: '20261214-4F2A1', estado: 'Pagada', nombre_cliente: 'Carlos', apellidos_cliente: 'Muñoz', fecha_orden: '2026-12-14T12:00:00', total: 5000 },
      { id_orden: 6, numero_orden: '20261213-9B7C2', estado: 'Pago fallido', nombre_cliente: 'Carlos', apellidos_cliente: 'Muñoz', fecha_orden: '2026-12-13T10:00:00', total: 2500 },
    ])

    renderConRuta(<HistorialCompras />, '/historialCompras/3', '/historialCompras/:id')

    expect(await screen.findByText('20261214-4F2A1')).toBeInTheDocument()
    expect(ordenesApi.listar).toHaveBeenCalledWith('3')
    expect(screen.getByText('Pagada')).toBeInTheDocument()
    expect(screen.getByText('Pago fallido')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Ver boleta' })[0]).toHaveAttribute('href', '/boleta/7')
  })

  it('avisa cuando el usuario no tiene compras', async () => {
    ordenesApi.listar.mockResolvedValue([])

    renderConRuta(<HistorialCompras />, '/historialCompras/3', '/historialCompras/:id')

    expect(await screen.findByText('No hay órdenes para mostrar.')).toBeInTheDocument()
  })

  it('avisa cuando no se indica el usuario o falla la carga', async () => {
    const { unmount } = renderConRuta(<HistorialCompras />, '/historialCompras', '/historialCompras')
    expect(screen.getByText('No se indicó el usuario.')).toBeInTheDocument()
    unmount()

    ordenesApi.listar.mockRejectedValue(new Error('No tienes acceso a esta orden.'))
    renderConRuta(<HistorialCompras />, '/historialCompras/3', '/historialCompras/:id')
    expect(await screen.findByText('No tienes acceso a esta orden.')).toBeInTheDocument()
  })
})