import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminCategorias from '../views/adminCategorias'
import { categoriasApi } from '../services/api'
import { renderConRuta } from './utils'

vi.mock('../services/api', () => ({
  urlImagen: (img) => img,
  categoriasApi: { listar: vi.fn(), crear: vi.fn(), actualizar: vi.fn(), eliminar: vi.fn() },
}))

const lista = [
  { id_categoria: 1, nombre_categoria: 'Congelados' },
  { id_categoria: 2, nombre_categoria: 'Despensa' },
]

describe('Vista Categorías del administrador', () => {
  it('valida el nombre, crea una categoría y edita otra', async () => {
    const user = userEvent.setup()
    categoriasApi.listar.mockResolvedValue(lista)
    categoriasApi.crear.mockResolvedValue({})
    categoriasApi.actualizar.mockResolvedValue({})

    renderConRuta(<AdminCategorias />, '/adminCategorias', '/adminCategorias')
    expect(await screen.findByText('Congelados')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Crear' }))
    expect(await screen.findByText('El nombre de la categoría es obligatorio.')).toBeInTheDocument()
    expect(categoriasApi.crear).not.toHaveBeenCalled()

    await user.type(screen.getByRole('textbox'), 'Mascotas')
    await user.click(screen.getByRole('button', { name: 'Crear' }))
    await waitFor(() => expect(categoriasApi.crear).toHaveBeenCalledWith('Mascotas'))
    expect(await screen.findByText('Categoría creada.')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    expect(screen.getByRole('textbox')).toHaveValue('Congelados')
    await user.clear(screen.getByRole('textbox'))
    await user.type(screen.getByRole('textbox'), 'Congelados y helados')
    await user.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() => expect(categoriasApi.actualizar).toHaveBeenCalledWith(1, 'Congelados y helados'))
    expect(await screen.findByText('Categoría actualizada.')).toBeInTheDocument()
  })

  it('elimina una categoría tras confirmar', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    categoriasApi.listar.mockResolvedValue(lista)
    categoriasApi.eliminar.mockResolvedValue(null)

    renderConRuta(<AdminCategorias />, '/adminCategorias', '/adminCategorias')
    await screen.findByText('Congelados')
    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])

    await waitFor(() => expect(categoriasApi.eliminar).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Categoría "Congelados" eliminada.')).toBeInTheDocument()
  })

  it('muestra el motivo cuando la categoría tiene productos activos', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    categoriasApi.listar.mockResolvedValue(lista)
    categoriasApi.eliminar.mockRejectedValue(new Error('No se puede eliminar: la categoría tiene 3 producto(s) activo(s).'))

    renderConRuta(<AdminCategorias />, '/adminCategorias', '/adminCategorias')
    await screen.findByText('Despensa')
    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[1])

    expect(await screen.findByText('No se puede eliminar: la categoría tiene 3 producto(s) activo(s).')).toBeInTheDocument()
  })
})