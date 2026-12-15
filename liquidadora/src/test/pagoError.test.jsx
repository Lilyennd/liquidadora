import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import PagoError from '../views/pagoError'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const respaldo = {
  mensaje: 'El pago fue anulado o rechazado por la entidad bancaria.',
  total: 4000,
  items: [
    { nombre: 'Aceite de Oliva 500 ml', precio: 3000, cantidad: 1 },
    { nombre: 'Masa Prepizza', precio: 1000, cantidad: 1 },
  ],
  datos: {
    nombre: 'Carlos', apellidos: 'Muñoz', correo: 'carlos@gmail.com', calle: 'Los Leones 789',
    departamento: '', nombre_region: 'Región Metropolitana de Santiago', nombre_comuna: 'La Florida', indicaciones: '',
  },
}

describe('Vista Pago Error', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('muestra el motivo y el resumen guardado en el checkout, y permite reintentar', async () => {
    sessionStorage.setItem('checkoutError', JSON.stringify(respaldo))

    renderConRuta(<PagoError />, '/pagoError', '/pagoError')

    expect(await screen.findByText(/No se pudo realizar el pago/)).toBeInTheDocument()
    expect(screen.getByText('El pago fue anulado o rechazado por la entidad bancaria.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Carlos')
    expect(screen.getByRole('row', { name: /Aceite de Oliva 500 ml/ })).toBeInTheDocument()
    expect(screen.getByText(/Total a pagar: \$4\.?000/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'VOLVER A REALIZAR EL PAGO' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/checkout')
  })

  it('con el id en la URL carga la orden desde el backend', async () => {
    apiFetch.mockResolvedValue(respuesta({
      numero_orden: '20261214-4F2A1', total: 5000, nombre_cliente: 'Carlos', apellidos_cliente: 'Muñoz',
      correo_cliente: 'carlos@gmail.com', calle: 'Los Leones 789', departamento: '',
      nombre_region: 'Región Metropolitana de Santiago', nombre_comuna: 'La Florida', indicaciones: '',
      detalle: [{ nombre_producto: 'Bandeja de 30 Huevos', precio_unitario: 5000, cantidad: 1, subtotal: 5000 }],
    }))

    renderConRuta(<PagoError />, '/pagoError?id=7', '/pagoError')

    expect(await screen.findByText(/nro #20261214-4F2A1/)).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/ordenes/7')
    expect(screen.getByText('Bandeja de 30 Huevos')).toBeInTheDocument()
  })

  it('sin respaldo ni id muestra los datos de ejemplo', async () => {
    renderConRuta(<PagoError />, '/pagoError', '/pagoError')

    expect(await screen.findByText(/nro #20261012-ERR01/)).toBeInTheDocument()
    expect(screen.getByText('Producto de prueba')).toBeInTheDocument()
  })
})