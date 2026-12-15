import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import Checkout from '../views/checkout'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  apiFetch: vi.fn(() => Promise.resolve({ ok: true, json: async () => [] })),
}))

const URL_WEBPAY = 'https://webpay3gint.transbank.cl/webpayserver/initTransaction'
let enviado

function simularApi({ pago = respuesta({ token: 'tok-123', url: URL_WEBPAY }), orden = respuesta({ id_orden: 99 }, true, 201) } = {}) {
  apiFetch.mockImplementation((url, o) => {
    if (url.startsWith('/api/regiones')) return Promise.resolve(respuesta([{ id_region: 7, nombre_region: 'Región Metropolitana de Santiago' }]))
    if (url.startsWith('/api/comunas')) return Promise.resolve(respuesta([{ id_comuna: 127, nombre_comuna: 'La Florida' }]))
    if (url === '/api/ordenes' && o?.method === 'POST') return Promise.resolve(orden)
    if (url.startsWith('/api/webpay/crear')) return Promise.resolve(pago)
    return Promise.resolve(respuesta({}))
  })
}

async function pagar() {
  renderConRuta(<Checkout />, '/checkout', '/checkout')
  fireEvent.change(await screen.findByLabelText(/Nombre/), { target: { name: 'nombre', value: 'Carlos' } })
  fireEvent.change(screen.getByLabelText(/Apellidos/), { target: { name: 'apellidos', value: 'Muñoz' } })
  fireEvent.change(screen.getByLabelText(/Correo/), { target: { name: 'correo', value: 'carlos@gmail.com' } })
  fireEvent.change(screen.getByLabelText(/Calle/), { target: { name: 'calle', value: 'Los Leones 789' } })
  fireEvent.change(screen.getByLabelText(/Región/), { target: { value: '7' } })
  const comuna = screen.getByLabelText(/Comuna/)
  await waitFor(() => expect(comuna).toHaveTextContent('La Florida'))
  fireEvent.change(comuna, { target: { value: '127' } })
  fireEvent.click(screen.getByRole('button', { name: /Pagar con Webpay/ }))
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  enviado = null
  vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function () {
    enviado = { accion: this.action, token: this.querySelector('input[name="token_ws"]')?.value }
  })
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 3, nombre: 'Carlos', id_rol: 1 }))
  localStorage.setItem('carrito', JSON.stringify([
    { id_producto: 1, nombre: 'Masa Prepizza', precio: 1000 },
    { id_producto: 8, nombre: 'Aceite de Oliva 500 ml', precio: 3000 },
  ]))
  simularApi()
})

describe('Checkout con Webpay', () => {
  it('crea la orden, pide el pago y envía al cliente a Transbank', async () => {
    await pagar()

    await waitFor(() => expect(enviado).not.toBeNull())
    expect(enviado).toEqual({ accion: URL_WEBPAY, token: 'tok-123' })
    expect(apiFetch).toHaveBeenCalledWith('/api/webpay/crear?id_orden=99', { method: 'POST' })
  })

  it('si no se puede crear la orden, va a /pagoError con el motivo', async () => {
    simularApi({ orden: respuesta({ error: 'Stock insuficiente' }, false, 400) })
    await pagar()

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/pagoError'))
    expect(JSON.parse(sessionStorage.getItem('checkoutError')).mensaje).toBe('Stock insuficiente')
    expect(enviado).toBeNull()
  })

  it('si Webpay falla, marca "Pago fallido" y va al error de esa orden', async () => {
    simularApi({ pago: respuesta({ error: 'Webpay caído' }, false, 400) })
    await pagar()

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/pagoError/99'))
    const put = apiFetch.mock.calls.find(([url, o]) => url === '/api/ordenes/99' && o?.method === 'PUT')
    expect(JSON.parse(put[1].body)).toEqual({ estado: 'Pago fallido' })
    expect(enviado).toBeNull()
  })
})