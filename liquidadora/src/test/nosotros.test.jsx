import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import Nosotros from '../views/nosotros'
import { renderConRuta } from './utils'

describe('Vista Nosotros (Cliente)', () => {
  it('muestra la presentación, las cifras, los 4 pasos y los 4 valores', () => {
    renderConRuta(<Nosotros />, '/nosotros', '/nosotros')

    expect(screen.getByRole('heading', { level: 1, name: /Tu almacén de confianza/ })).toBeInTheDocument()
    expect(screen.getByText('Quiénes somos')).toBeInTheDocument()
    ;['100%', '+30%', '24 h'].forEach((cifra) => expect(screen.getByText(cifra)).toBeInTheDocument())

    ;['Seleccionamos', 'Ordenamos', 'Preparamos', 'Entregamos'].forEach((paso) => {
      expect(screen.getByRole('heading', { level: 3, name: paso })).toBeInTheDocument()
    })
    ;['Cercanía', 'Precio justo', 'Confianza', 'Comunidad'].forEach((valor) => {
      expect(screen.getByRole('heading', { level: 3, name: valor })).toBeInTheDocument()
    })
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3)
  })

  it('enlaza el banner final al catálogo de productos', () => {
    renderConRuta(<Nosotros />, '/nosotros', '/nosotros')

    expect(screen.getByRole('link', { name: 'Ver productos' })).toHaveAttribute('href', '/productos')
    expect(screen.getByAltText('Liquidadora LB')).toBeInTheDocument()
  })
})