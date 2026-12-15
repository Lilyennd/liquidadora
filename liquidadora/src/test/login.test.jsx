import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import Login from '../views/login'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const entrar = (correo, password) => {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: correo } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

beforeEach(() => {
  apiFetch.mockReset()
  localStorage.clear()
  renderConRuta(<Login />, '/login', '/login')
})

describe('Vista Login', () => {
  it('valida correo y contraseña sin llamar al backend', () => {
    entrar('carlos@', 'cli12345')
    expect(screen.getByText('Ingresa un correo válido, por ejemplo nombre@gmail.com.')).toBeInTheDocument()

    entrar('cliente@gmail.com', 'ab')
    expect(screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.')).toBeInTheDocument()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('guarda la sesión y manda al admin a /admin', async () => {
    apiFetch.mockResolvedValue(respuesta({ token: 'jwt', usuario: { id_usuario: 3, nombre: 'Carlos', id_rol: 2 } }))

    entrar('admin@duoc.cl', 'admin123')

    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/admin'))
    expect(apiFetch).toHaveBeenCalledTimes(1)
    expect(apiFetch.mock.calls[0][0]).toBe('/api/login')
    expect(localStorage.getItem('token')).toBe('jwt')
  })

  it('muestra el error si las credenciales son inválidas', async () => {
    apiFetch.mockResolvedValue(respuesta({ error: 'Credenciales inválidas' }, false, 401))

    entrar('cliente@gmail.com', 'mala1234')

    expect(await screen.findByText('Credenciales inválidas')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })
})