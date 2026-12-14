import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { apiFetch, dashboardApi } from '../services/api'

const formatearPrecio = (valor) => Number(valor).toLocaleString('es-CL')

const COLORES = ['#2e7d32', '#f57c00', '#1565c0', '#8e24aa', '#c62828', '#00838f', '#6d4c41', '#7cb342', '#ad1457', '#455a64']

// Tarjeta chica: título pequeño, valor y una línea de detalle
export function TarjetaResumen({ titulo, valor, detalle, clase, to, oscuro = false }) {
  const card = (
    <div className={`card h-100 border-0 shadow-sm ${clase} ${oscuro ? 'text-dark' : 'text-white'}`}>
      <div className="card-body py-2 px-3">
        <div className="small fw-semibold" style={{ opacity: 0.9 }}>{titulo}</div>
        <div className="fs-4 fw-bold lh-sm">{valor}</div>
        <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>{detalle}</div>
      </div>
    </div>
  )
  return (
    <div className="col-6 col-md-4 col-xl-3">
      {to ? <Link to={to} className="text-decoration-none">{card}</Link> : card}
    </div>
  )
}

const ACCESOS = [
  { to: '/adminOrdenes', texto: 'Órdenes / Boletas' },
  { to: '/inventario', texto: 'Productos' },
  { to: '/productosCriticos', texto: 'Productos críticos' },
  { to: '/adminCategorias', texto: 'Categorías' },
  { to: '/adminContactos', texto: 'Mensajes de contacto' },
  { to: '/listarUsuarios', texto: 'Usuarios' },
  { to: '/reportes', texto: 'Reportes' },
  { to: '/perfil', texto: 'Perfil' },
]

function GraficoVentas({ ventas }) {
  if (ventas.length === 0) {
    return <p className="text-center text-muted mb-0">Aún no hay ventas pagadas para graficar.</p>
  }

  const datos = ventas.map((v) => ({
    categoria: v.categoria,
    ingresos: Number(v.ingresos),
    unidades: Number(v.unidades),
  }))

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <h6 className="fw-bold text-center">Ingresos por categoría ($)</h6>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={datos} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={(v) => '$' + formatearPrecio(v)} />
              <YAxis type="category" dataKey="categoria" width={140} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => ['$' + formatearPrecio(v), 'Ingresos']} />
              <Bar dataKey="ingresos" radius={[0, 4, 4, 0]}>
                {datos.map((_, i) => (
                  <Cell key={i} fill={COLORES[i % COLORES.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="col-lg-5">
        <h6 className="fw-bold text-center">Unidades vendidas por categoría</h6>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={datos} dataKey="unidades" nameKey="categoria" outerRadius={85} label={(e) => e.unidades}>
                {datos.map((_, i) => (
                  <Cell key={i} fill={COLORES[i % COLORES.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => [v + ' unidades', 'Vendidas']} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [resumen, setResumen] = useState(null)
  const [ventas, setVentas] = useState(null)
  const [error, setError] = useState('')
  const [errorVentas, setErrorVentas] = useState('')

  useEffect(() => {
    let vigente = true

    dashboardApi
      .resumen()
      .then((datos) => vigente && setResumen(datos))
      .catch((err) => vigente && setError(err.message))

    apiFetch('/api/dashboard/ventas-categoria')
      .then(async (res) => {
        const datos = await res.json().catch(() => null)
        if (!res.ok) throw new Error((datos && datos.error) || 'Error ' + res.status)
        return datos
      })
      .then((datos) => vigente && setVentas(Array.isArray(datos) ? datos : []))
      .catch((err) => vigente && setErrorVentas(err.message))

    return () => {
      vigente = false
    }
  }, [])

  return (
    <div className="background min-vh-100">
      <div className="container py-5">
        <h1 className="text-center mb-4 herotitulo" style={{ color: 'var(--lb-green-dark)' }}>Dashboard</h1>
        {error && <p className="text-danger text-center">No se pudo cargar el resumen: {error}</p>}
        {!error && !resumen && <p className="text-center">Cargando...</p>}

        {resumen && (
          <div className="row g-2 mb-4" id="tarjetasResumen">
            <TarjetaResumen titulo="Compras" valor={resumen.compras} clase="bg-primary"
              detalle="Pagadas, enviadas y entregadas" to="/adminOrdenes" />
            <TarjetaResumen titulo="Ingresos" valor={'$' + formatearPrecio(resumen.ingresos)} clase="bg-success"
              detalle="Total de ventas" />
            <TarjetaResumen titulo="Productos" valor={resumen.productos} clase="bg-info"
              detalle="Activos en catálogo" to="/inventario" oscuro />
            <TarjetaResumen titulo="Inventario" valor={resumen.inventario_unidades} clase="bg-dark"
              detalle="Unidades en stock" />
            <TarjetaResumen titulo="Usuarios" valor={resumen.usuarios} clase="bg-warning"
              detalle="Cuentas activas" to="/listarUsuarios" oscuro />
            <TarjetaResumen titulo="Nuevos usuarios" valor={resumen.usuarios_nuevos_30d} clase="bg-secondary"
              detalle="Últimos 30 días" />
            <TarjetaResumen titulo="Stock crítico" valor={resumen.productos_criticos} clase="bg-danger"
              detalle="Igual o bajo el mínimo" to="/productosCriticos" />
            <TarjetaResumen titulo="Mensajes sin leer" valor={resumen.mensajes_sin_leer} clase="bg-primary"
              detalle="Ver bandeja de contacto" to="/adminContactos" />
          </div>
        )}

        <div className="card shadow border-0 rounded-4 p-4 mb-4" id="ventasCategoria">
          <h5 className="fw-bold mb-3">Ventas por categoría</h5>
          {errorVentas && <p className="text-danger mb-0">No se pudo cargar el gráfico: {errorVentas}</p>}
          {!errorVentas && !ventas && <p className="text-muted mb-0">Cargando gráfico...</p>}
          {!errorVentas && ventas && <GraficoVentas ventas={ventas} />}
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-2" id="accesosRapidos">
          {ACCESOS.map((acceso) => (
            <Link key={acceso.to} to={acceso.to} className="btn btn-outline-light btn-sm">
              {acceso.texto}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}