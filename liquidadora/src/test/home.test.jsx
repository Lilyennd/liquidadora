import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import Home from '../views/home'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

describe('Vista Home (Cliente)', () => {
  it('muestra la portada y un acordeón de preguntas frecuentes que abre y cierra', async () => {
    apiFetch.mockResolvedValue(respuesta([]))

    renderConRuta(<Home />, '/home', '/home')

    expect(await screen.findByRole('heading', { level: 1, name: /almacén de confianza/ })).toBeInTheDocument()

    const botones = screen.getAllByRole('button')
    expect(botones).toHaveLength(5)
    expect(botones[0]).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(botones[0])
    expect(botones[0]).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(botones[0])
    expect(botones[0]).toHaveAttribute('aria-expanded', 'false')
  })

  it('informa la dirección de retiro y los accesos al catálogo', async () => {
    apiFetch.mockResolvedValue(respuesta([]))

    renderConRuta(<Home />, '/home', '/home')

    fireEvent.click(await screen.findByRole('button', { name: /dónde retiro/i }))
    expect(screen.getByText(/Froilán Lagos Sepúlveda 1384, La Florida/)).toBeInTheDocument()

    expect(screen.getAllByRole('link', { name: 'Ver productos' })[0]).toHaveAttribute('href', '/productos')
    expect(screen.getByRole('link', { name: 'Ver ofertas' })).toHaveAttribute('href', '/ofertas')
  })
})