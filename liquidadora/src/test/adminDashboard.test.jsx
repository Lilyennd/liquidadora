import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import AdminDashboard from '../views/adminDashboard'
import { apiFetch, dashboardApi } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(),
  dashboardApi: { resumen: vi.fn() },
}))

describe('Vista Dashboard del administrador', () => {
  it('muestra las tarjetas de resumen y los accesos rápidos', async () => {
    apiFetch.mockResolvedValue(respuesta([]))
    dashboardApi.resumen.mockResolvedValue({
      compras: 12, ingresos: 125000, productos: 15, inventario_unidades: 420,
      usuarios: 5, usuarios_nuevos_30d: 2, productos_criticos: 3, mensajes_sin_leer: 4,
    })

    renderConRuta(<AdminDashboard />, '/admin', '/admin')

    expect(await screen.findByText('$125.000')).toBeInTheDocument()
    expect(screen.getByText('420')).toBeInTheDocument()
    expect(screen.getByText('Últimos 30 días')).toBeInTheDocument()
    expect(screen.getByText('Igual o bajo el mínimo')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/dashboard/ventas-categoria')

    expect(screen.getByRole('link', { name: 'Reportes' })).toHaveAttribute('href', '/reportes')
    expect(screen.getByRole('link', { name: 'Órdenes / Boletas' })).toHaveAttribute('href', '/adminOrdenes')
    expect(screen.getByRole('link', { name: 'Productos críticos' })).toHaveAttribute('href', '/productosCriticos')
    expect(screen.getByRole('link', { name: /Mensajes sin leer/ })).toHaveAttribute('href', '/adminContactos')
  })

  it('muestra el error cuando no se puede cargar el resumen', async () => {
    apiFetch.mockResolvedValue(respuesta([]))
    dashboardApi.resumen.mockRejectedValue(new Error('No tienes permisos para esta acción'))

    renderConRuta(<AdminDashboard />, '/admin', '/admin')

    expect(await screen.findByText(/No se pudo cargar el resumen: No tienes permisos para esta acción/)).toBeInTheDocument()
  })

  it('avisa cuando no hay ventas y cuando falla el gráfico', async () => {
    dashboardApi.resumen.mockResolvedValue({})
    apiFetch.mockResolvedValue(respuesta([]))

    const { unmount } = renderConRuta(<AdminDashboard />, '/admin', '/admin')
    expect(await screen.findByText('Aún no hay ventas pagadas para graficar.')).toBeInTheDocument()
    unmount()

    apiFetch.mockResolvedValue(respuesta({ error: 'Sin permisos' }, false, 403))
    renderConRuta(<AdminDashboard />, '/admin', '/admin')
    expect(await screen.findByText(/No se pudo cargar el gráfico: Sin permisos/)).toBeInTheDocument()
  })
})