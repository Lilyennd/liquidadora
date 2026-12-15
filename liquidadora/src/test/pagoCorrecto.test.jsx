import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PagoCorrecto from '../views/pagoCorrecto'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const orden = {
  id_orden: 7, numero_orden: '20261214-4F2A1', estado: 'Pagada',
  nombre_cliente: 'Carlos', apellidos_cliente: 'Muñoz', correo_cliente: 'carlos@gmail.com',
  calle: 'Los Leones 789', departamento: '', nombre_comuna: 'La Florida',
  nombre_region: 'Región Metropolitana de Santiago', indicaciones: '', opcion_entrega: 'Despacho', total: 5000,
  detalle: [{ id_producto: 15, nombre_producto: 'Bandeja de 30 Huevos', imagen_producto: 'huevos.jpeg', precio_unitario: 5000, cantidad: 1, subtotal: 5000 }],
}

const montar = () => renderConRuta(<PagoCorrecto />, '/pagoCorrecto/7', '/pagoCorrecto/:id')

describe('Vista Pago Correcto', () => {
  it('muestra la boleta, vacía el carrito y borra el respaldo de error', async () => {
    localStorage.setItem('carrito', JSON.stringify([{ nombre: 'Bandeja de 30 Huevos', precio: 5000, id_producto: 15 }]))
    sessionStorage.setItem('checkoutError', '{}')
    apiFetch.mockResolvedValue(respuesta(orden))

    montar()

    expect(await screen.findByText('#20261214-4F2A1')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/ordenes/7')
    expect(screen.getByText('Bandeja de 30 Huevos')).toBeInTheDocument()
    expect(screen.getByText(/Total pagado: \$5\.?000/)).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([])
    expect(sessionStorage.getItem('checkoutError')).toBeNull()
  })

  it('si la orden no está pagada, manda a la pantalla de error', async () => {
    apiFetch.mockResolvedValue(respuesta({ ...orden, estado: 'Pago fallido' }))

    montar()

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/pagoError/7'))
  })

  it('envía la boleta por correo desde el botón', async () => {
    const user = userEvent.setup()
    apiFetch.mockImplementation((url, opciones) =>
      Promise.resolve(opciones?.method === 'POST'
        ? respuesta({ mensaje: 'Boleta enviada a carlos@gmail.com' })
        : respuesta(orden)),
    )

    montar()
    await user.click(await screen.findByRole('button', { name: 'Enviar boleta por email' }))

    expect(await screen.findByText('Boleta enviada a carlos@gmail.com')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/ordenes/7/email', { method: 'POST' })
  })

  it('muestra el error del backend si el correo no se pudo enviar', async () => {
    const user = userEvent.setup()
    apiFetch.mockImplementation((url, opciones) =>
      Promise.resolve(opciones?.method === 'POST'
        ? respuesta({ error: 'No se pudo enviar el correo. Intenta de nuevo más tarde.' }, false, 400)
        : respuesta(orden)),
    )

    montar()
    await user.click(await screen.findByRole('button', { name: 'Enviar boleta por email' }))

    expect(await screen.findByText('No se pudo enviar el correo. Intenta de nuevo más tarde.')).toBeInTheDocument()
  })

  it('avisa cuando la orden no existe', async () => {
    apiFetch.mockResolvedValue({ status: 404, json: async () => ({}) })

    montar()

    expect(await screen.findByText('No encontramos la orden solicitada.')).toBeInTheDocument()
  })

  it('avisa cuando no se indica la orden', () => {
    renderConRuta(<PagoCorrecto />, '/pagoCorrecto', '/pagoCorrecto')

    expect(screen.getByText('No se indicó el número de la orden.')).toBeInTheDocument()
  })
})