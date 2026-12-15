import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import RutaAdmin, { RutaPrivada, RutaStaff } from '../views/RutaAdmin'

function dibujar(Guardia, ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<Guardia />}>
          <Route path="/protegida" element={<p>Contenido protegido</p>} />
        </Route>
        <Route path="/login" element={<p>Pantalla de login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const iniciarSesion = (id_rol) =>
  localStorage.setItem('usuarioActual', JSON.stringify({ id_usuario: 1, id_rol }))

// Rol 1 = Cliente, 2 = Administrador, 3 = Vendedor
describe('Guardias de ruta', () => {
  it('RutaAdmin: deja pasar solo al administrador', () => {
    const sinSesion = dibujar(RutaAdmin, '/protegida')
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    sinSesion.unmount()

    iniciarSesion(1)
    const cliente = dibujar(RutaAdmin, '/protegida')
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    cliente.unmount()

    iniciarSesion(3)
    const vendedor = dibujar(RutaAdmin, '/protegida')
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    vendedor.unmount()

    iniciarSesion(2)
    dibujar(RutaAdmin, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('RutaStaff: deja pasar al administrador y al vendedor, pero no al cliente', () => {
    iniciarSesion(1)
    const cliente = dibujar(RutaStaff, '/protegida')
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    cliente.unmount()

    iniciarSesion(3)
    const vendedor = dibujar(RutaStaff, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
    vendedor.unmount()

    iniciarSesion(2)
    dibujar(RutaStaff, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('RutaPrivada: deja pasar a cualquiera con sesión', () => {
    const sinSesion = dibujar(RutaPrivada, '/protegida')
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    sinSesion.unmount()

    iniciarSesion(1)
    dibujar(RutaPrivada, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })
})