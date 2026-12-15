import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminContactos from '../views/adminContactos'
import { contactoApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  contactoApi: { listar: vi.fn(), marcarLeido: vi.fn(), eliminar: vi.fn() },
}))

const mensajesMock = [
  { id_contacto: 1, nombre: 'Ana Pérez', correo: 'ana@gmail.com', comentario: 'Consulta por stock de arroz', fecha_envio: '2026-12-10T10:00:00', leido: false },
  { id_contacto: 2, nombre: 'Pedro Morales', correo: 'pedro@duocuc.cl', comentario: 'Horario de atención el domingo', fecha_envio: '2026-12-11T15:30:00', leido: true },
]

describe('Vista Bandeja de Contacto (Admin)', () => {
  it('lista los mensajes, filtra por estado y texto, marca como leído y elimina', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    contactoApi.listar.mockResolvedValue(mensajesMock)
    contactoApi.marcarLeido.mockResolvedValue({ ...mensajesMock[0], leido: true })
    contactoApi.eliminar.mockResolvedValue({})

    renderConRuta(<AdminContactos />, '/adminContactos', '/adminContactos')

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('Pedro Morales')).toBeInTheDocument()
    expect(screen.getByText('Sin leer: 1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ana@gmail.com' })).toHaveAttribute('href', 'mailto:ana@gmail.com')

    const selectEstado = screen.getByLabelText('Filtrar mensajes por estado')
    await user.selectOptions(selectEstado, 'Sin leer')
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.queryByText('Pedro Morales')).not.toBeInTheDocument()

    await user.selectOptions(selectEstado, 'Todos')
    const buscador = screen.getByPlaceholderText('Buscar por nombre, correo o contenido del mensaje')
    await user.type(buscador, 'domingo')
    expect(screen.getByText('Pedro Morales')).toBeInTheDocument()
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument()

    await user.clear(buscador)
    await user.click(screen.getByRole('button', { name: 'Marcar leído' }))
    await waitFor(() => expect(contactoApi.marcarLeido).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Mensaje marcado como leído.')).toBeInTheDocument()
    expect(screen.getByText('Sin leer: 0')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    await waitFor(() => expect(contactoApi.eliminar).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Mensaje eliminado correctamente.')).toBeInTheDocument()
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument()
  })

  it('avisa cuando no hay mensajes', async () => {
    contactoApi.listar.mockResolvedValue([])

    renderConRuta(<AdminContactos />, '/adminContactos', '/adminContactos')

    expect(await screen.findByText('No hay mensajes para mostrar.')).toBeInTheDocument()
  })

  it('muestra un mensaje de error si falla la carga desde el backend', async () => {
    contactoApi.listar.mockRejectedValue(new Error('Fallo de conexión'))

    renderConRuta(<AdminContactos />, '/adminContactos', '/adminContactos')

    expect(await screen.findByText(/No se pudieron cargar los mensajes: Fallo de conexión/)).toBeInTheDocument()
  })
})