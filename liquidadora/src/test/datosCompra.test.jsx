import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { formatearPrecio, DatosCliente, TablaCompra } from '../views/DatosCompra'
import { urlImagen } from '../services/api'

const cliente = {
  nombre: 'Carlos', apellidos: 'Muñoz', correo: 'c@gmail.com', calle: 'Los Leones 789',
  region: 'Región Metropolitana de Santiago', comuna: 'La Florida', indicaciones: 'Timbre',
}

const filas = [
  { nombre: 'Huevos', precio: 5000, cantidad: 2, subtotal: 10000, imagen: 'huevos.jpeg' },
  { nombre: 'Lavaloza', precio: 1800, cantidad: 1, subtotal: 1800 },
]

it('formatea precios y arma la ruta de imagen', () => {
  expect(formatearPrecio('3000')).toBe(Number(3000).toLocaleString('es-CL'))
  expect(urlImagen('huevos.jpeg', 'productos')).toBe('/img/productos/huevos.jpeg')
  expect(urlImagen('', 'productos')).toBe('/img/fondoaz.jpg')
})

it('DatosCliente muestra los datos en solo lectura', () => {
  render(<DatosCliente cliente={cliente} />)
  expect(screen.getByLabelText('Nombre')).toHaveValue('Carlos')
  expect(screen.getByLabelText('Nombre')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Comuna')).toHaveValue('La Florida')
})

it('TablaCompra muestra las filas y oculta la imagen si conImagen es false', () => {
  const { container, rerender } = render(<TablaCompra filas={filas} />)
  expect(screen.getAllByRole('row')).toHaveLength(3)
  expect(container.querySelectorAll('img')[1]).toHaveAttribute('src', '/img/fondoaz.jpg')

  rerender(<TablaCompra filas={filas} conImagen={false} />)
  expect(container.querySelectorAll('img')).toHaveLength(0)
})