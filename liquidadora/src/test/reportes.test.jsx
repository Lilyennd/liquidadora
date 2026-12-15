import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import Reportes from '../views/reportes'
import { API_URL, apiFetch, ordenesApi } from '../services/api'
import { renderConRuta } from './utils'

let descargas = []
let token = ''

const leerBlob = (blob) =>
  new Promise((resolve) => {
    const lector = new FileReader()
    lector.onload = () => resolve(String(lector.result))
    lector.readAsText(blob)
  })

// Abre Reportes, pulsa el botón y devuelve el nombre del archivo y sus líneas
const descargar = async (textoBoton) => {
  renderConRuta(<Reportes />, '/reportes', '/reportes')
  const boton = await screen.findByText(textoBoton)
  await waitFor(() => expect(boton).not.toBeDisabled(), { timeout: 10000 })
  fireEvent.click(boton)

  const texto = await leerBlob(descargas[0].blob)
  return {
    nombre: descargas[0].nombre,
    lineas: texto.replace(/^\uFEFF/, '').split('\r\n').filter(Boolean),
  }
}

beforeAll(async () => {
  const res = await fetch(API_URL + '/api/v1/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'admin@profesor.duoc.cl', password: 'admin123' }),
  })
  if (!res.ok) throw new Error('Login falló (' + res.status + '). ¿Está corriendo el backend?')
  token = (await res.json()).token
}, 20000)

beforeEach(() => {
  localStorage.setItem('token', token)
  descargas = []
  URL.createObjectURL = vi.fn((blob) => {
    descargas.push({ blob })
    return 'blob:falso'
  })
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
    descargas[descargas.length - 1].nombre = this.download
  })
})

afterEach(() => vi.restoreAllMocks())

describe('Reportes con backend real', () => {
  it('descarga el Excel de inventario', async () => {
    const productos = await (await apiFetch('/api/productos')).json()
    const { nombre, lineas } = await descargar('Excel: inventario')

    expect(nombre).toBe('reporte-inventario.csv')
    expect(lineas[0]).toBe('"Código";"Producto";"Stock";"Precio";"Valor en stock"')
    expect(lineas).toHaveLength(productos.length + 1)
  }, 20000)

  it('descarga el Excel de ventas', async () => {
    const ordenes = await ordenesApi.listar(null, { desde: '', hasta: '' })
    const { nombre, lineas } = await descargar('Excel: ventas')

    expect(nombre).toBe('reporte-ventas.csv')
    expect(lineas).toHaveLength(ordenes.length + 1)
  }, 20000)
})