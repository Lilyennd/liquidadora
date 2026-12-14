import { useEffect, useState } from 'react'
import { categoriasApi, urlImagen } from '../services/api'
import { IMAGENES_PRODUCTO } from '../services/imagenes'

export function useCatalogosProducto() {
  const [categorias, setCategorias] = useState([])

  useEffect(() => {
    let vigente = true
    categoriasApi
      .listar()
      .then((lista) => {
        if (vigente) setCategorias(Array.isArray(lista) ? lista : [])
      })
      .catch((err) => console.log('Error al traer las categorías:', err))
    return () => {
      vigente = false
    }
  }, [])

  return { categorias }
}

// Devuelve un mensaje de error o '' si todo está bien
export function validarProducto(datos) {
  const codigo = String(datos.codigo_producto || '').trim()
  const nombre = String(datos.nombre || '').trim()

  if (codigo.length < 3) return 'El código es obligatorio y debe tener al menos 3 caracteres.'
  if (!nombre) return 'El nombre del producto es obligatorio.'
  if (datos.precio === '' || Number(datos.precio) < 0) return 'El precio debe ser un número igual o mayor a cero.'
  if (datos.id_categoria === '') return 'Debes seleccionar una categoría.'
  if (datos.stock === '' || !Number.isInteger(Number(datos.stock)) || Number(datos.stock) < 0) {
    return 'El stock debe ser un número entero igual o mayor a cero.'
  }
  if (datos.stock_critico !== '' &&
      (!Number.isInteger(Number(datos.stock_critico)) || Number(datos.stock_critico) < 0)) {
    return 'El stock crítico debe ser un número entero igual o mayor a cero.'
  }
  if (datos.en_oferta &&
      (datos.precio_original === '' || Number(datos.precio_original) <= Number(datos.precio))) {
    return 'Para un producto en oferta, el precio original debe ser mayor al precio de liquidación.'
  }
  return ''
}

// Arma el JSON exactamente como lo espera ProductoRequest
export function armarProducto(datos) {
  return {
    codigo_producto: datos.codigo_producto.trim(),
    nombre: datos.nombre.trim(),
    descripcion: datos.descripcion.trim() || null,
    precio: Number(datos.precio),
    precio_original: datos.en_oferta ? Number(datos.precio_original) : null,
    en_oferta: !!datos.en_oferta,
    stock: Number(datos.stock),
    stock_critico: Number(datos.stock_critico) || 0,
    fecha_vencimiento: datos.fecha_vencimiento || null,
    id_categoria: Number(datos.id_categoria),
    imagen_principal: datos.imagen_principal || null,
  }
}

export default function CamposProducto({ datos, onChange, categorias = [] }) {
  // Si el producto ya tiene una imagen que no está en la lista, igual se muestra
  const imagenes = datos.imagen_principal && !IMAGENES_PRODUCTO.includes(datos.imagen_principal)
    ? [datos.imagen_principal, ...IMAGENES_PRODUCTO]
    : IMAGENES_PRODUCTO

  return (
    <>
      <div className="mb-3">
        <label htmlFor="codigo_producto" className="form-label">Código *</label>
        <input id="codigo_producto" className="form-control" maxLength={50}
          value={datos.codigo_producto} onChange={onChange} />
      </div>

      <div className="mb-3">
        <label htmlFor="nombre" className="form-label">Nombre *</label>
        <input id="nombre" className="form-control" maxLength={100}
          value={datos.nombre} onChange={onChange} />
      </div>

      <div className="mb-3">
        <label htmlFor="descripcion" className="form-label">Descripción</label>
        <textarea id="descripcion" className="form-control" rows={2} maxLength={500}
          value={datos.descripcion} onChange={onChange} />
      </div>

      <div className="row">
        <div className="col-md-6 mb-3">
          <label htmlFor="precio" className="form-label">Precio de liquidación * (lo que paga el cliente)</label>
          <input id="precio" type="number" min="0" step="1" className="form-control"
            value={datos.precio} onChange={onChange} />
        </div>
        <div className="col-md-6 mb-3">
          <label htmlFor="id_categoria" className="form-label">Categoría *</label>
          <select id="id_categoria" className="form-select"
            value={datos.id_categoria} onChange={onChange}>
            <option value="">Selecciona...</option>
            {categorias.map((c) => (
              <option key={c.id_categoria} value={c.id_categoria}>{c.nombre_categoria}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="row align-items-end">
        <div className="col-md-6 mb-3">
          <div className="form-check">
            <input id="en_oferta" type="checkbox" className="form-check-input"
              checked={!!datos.en_oferta}
              onChange={(e) => onChange({ target: { id: 'en_oferta', value: e.target.checked } })} />
            <label htmlFor="en_oferta" className="form-check-label">Producto en oferta</label>
          </div>
        </div>
        <div className="col-md-6 mb-3">
          <label htmlFor="precio_original" className="form-label">Precio original (antes)</label>
          <input id="precio_original" type="number" min="0" step="1" className="form-control"
            disabled={!datos.en_oferta} value={datos.precio_original} onChange={onChange} />
        </div>
      </div>

      <div className="row">
        <div className="col-md-4 mb-3">
          <label htmlFor="stock" className="form-label">Stock *</label>
          <input id="stock" type="number" min="0" step="1" className="form-control"
            value={datos.stock} onChange={onChange} />
        </div>
        <div className="col-md-4 mb-3">
          <label htmlFor="stock_critico" className="form-label">Stock crítico</label>
          <input id="stock_critico" type="number" min="0" step="1" className="form-control"
            value={datos.stock_critico} onChange={onChange} />
        </div>
        <div className="col-md-4 mb-3">
          <label htmlFor="fecha_vencimiento" className="form-label">Fecha de vencimiento</label>
          <input id="fecha_vencimiento" type="date" className="form-control"
            value={datos.fecha_vencimiento} onChange={onChange} />
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="imagen_principal" className="form-label">Imagen</label>
        <select id="imagen_principal" className="form-select"
          value={datos.imagen_principal} onChange={onChange}>
          <option value="">Sin imagen</option>
          {imagenes.map((img) => (
            <option key={img} value={img}>{img}</option>
          ))}
        </select>
        {datos.imagen_principal && (
          <img src={urlImagen(datos.imagen_principal, 'productos')} alt="Vista previa"
            className="mt-2 rounded" style={{ maxHeight: 120 }} />
        )}
      </div>
    </>
  )
}