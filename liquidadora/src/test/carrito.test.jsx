import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import Carrito from '../views/Carrito'
import { renderConRuta } from './utils'

vi.mock('bootstrap', () => ({
  Offcanvas: class {
    static getInstance() {
      return null
    }
    hide() {}
  },
}))

const carrito = [
  { nombre: 'Masa Prepizza', precio: 1000, id_producto: 1 },
  { nombre: 'Aceite de Oliva 500 ml', precio: 3000, id_producto: 8 },
]

describe('Componente Carrito lateral (Cliente)', () => {
  it('lista los productos, calcula el total y ejecuta sus acciones', () => {
    const onQuitar = vi.fn()
    const onVaciar = vi.fn()
    const onPagar = vi.fn()

    renderConRuta(
      <Carrito carrito={carrito} onQuitar={onQuitar} onVaciar={onVaciar} onPagar={onPagar} />,
      '/carrito',
      '/carrito',
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Masa Prepizza')).toBeInTheDocument()
    expect(screen.getByText('4.000')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: '✕' })[1])
    expect(onQuitar).toHaveBeenCalledWith(1)

    fireEvent.click(screen.getByRole('button', { name: 'Vaciar Carrito' }))
    expect(onVaciar).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Ir a Pagar' }))
    expect(onPagar).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /Detalles de la Compra/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/checkout')
  })

  it('con el carrito vacío avisa y deshabilita vaciar y pagar', () => {
    renderConRuta(
      <Carrito carrito={[]} onQuitar={vi.fn()} onVaciar={vi.fn()} onPagar={vi.fn()} />,
      '/carrito',
      '/carrito',
    )

    expect(screen.getByText('El carrito está vacío.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vaciar Carrito' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Ir a Pagar' })).toBeDisabled()
  })
})