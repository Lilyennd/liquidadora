import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import Contacto, { validarContacto } from '../views/contacto'
import { apiFetch } from '../services/api'
import { renderConRuta, respuesta } from './utils'

vi.mock('../services/api', () => ({ urlImagen: (img) => img, apiFetch: vi.fn() }))

const COMENTARIO = 'Consulta por stock de arroz y horarios en La Florida'

const completarYEnviar = (correo = 'ana@gmail.com') => {
  fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana Pérez' } })
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: correo } })
  fireEvent.change(screen.getByLabelText('Comentario'), { target: { value: COMENTARIO } })
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
}

describe('Vista Contacto', () => {
  it('marca los tres campos obligatorios cuando se envía vacío', () => {
    renderConRuta(<Contacto />, '/contacto')

    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('El correo es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('El comentario es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('Revisa los campos marcados antes de enviar.')).toBeInTheDocument()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('rechaza un correo mal escrito o de un dominio no permitido', () => {
    renderConRuta(<Contacto />, '/contacto')

    completarYEnviar('ana@dominio')
    expect(screen.getByText('Ingresa un correo válido, por ejemplo nombre@gmail.com.')).toBeInTheDocument()

    completarYEnviar('ana@hotmail.com')
    expect(screen.getByText('Usa un correo @duoc.cl, @duocuc.cl, @profesor.duoc.cl o @gmail.com.')).toBeInTheDocument()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('envía el mensaje al backend, confirma en pantalla y limpia el formulario', async () => {
    apiFetch.mockResolvedValue(respuesta({ id_contacto: 1 }, true, 201))

    renderConRuta(<Contacto />, '/contacto')
    completarYEnviar()

    expect(await screen.findByText('¡Gracias! Tu mensaje fue enviado.')).toBeInTheDocument()
    const [url, opciones] = apiFetch.mock.calls[0]
    expect(url).toBe('/api/contacto')
    expect(opciones.method).toBe('POST')
    expect(JSON.parse(opciones.body)).toEqual({ nombre: 'Ana Pérez', correo: 'ana@gmail.com', comentario: COMENTARIO })
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('')
  })

  it('avisa cuando el servidor rechaza el mensaje', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    apiFetch.mockResolvedValue(respuesta({ error: 'Error interno del servidor' }, false, 500))

    renderConRuta(<Contacto />, '/contacto')
    completarYEnviar()

    expect(await screen.findByText('Hubo un problema al enviar tu mensaje. Intenta de nuevo.')).toBeInTheDocument()
  })
})

describe('validarContacto', () => {
  it('no devuelve errores con datos válidos', () => {
    expect(validarContacto({ nombre: 'Ana', correo: 'ana@gmail.com', comentario: 'Hola' })).toEqual({})
  })

  it('valida el largo máximo del comentario', () => {
    const errores = validarContacto({ nombre: 'Ana', correo: 'ana@gmail.com', comentario: 'x'.repeat(501) })
    expect(errores.comentario).toBe('El comentario no puede superar 500 caracteres.')
  })
})