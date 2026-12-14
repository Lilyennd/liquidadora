import { useState } from 'react'
import { subirImagen, urlImagen } from '../services/api'

const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

export default function SubirImagen({ tipo, valor, onCambio, etiqueta = 'Imagen' }) {
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')

  const elegir = async (e) => {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return

    if (!TIPOS.includes(archivo.type)) {
      setError('Formato no permitido. Usa JPG, PNG o WEBP.')
      return
    }
    if (archivo.size > MAX_BYTES) {
      setError('La imagen supera los 5 MB.')
      return
    }

    setError('')
    setSubiendo(true)
    try {
      const ruta = await subirImagen(tipo, archivo)
      onCambio(ruta)
    } catch (err) {
      setError('No se pudo subir la imagen: ' + err.message)
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div className="mb-3">
      <label className="form-label">{etiqueta}</label>
      <input type="file" className="form-control" accept="image/png,image/jpeg,image/webp"
        onChange={elegir} disabled={subiendo} />
      <div className="form-text">JPG, PNG o WEBP, máximo 5 MB.</div>
      {subiendo && <div className="text-muted small mt-1">Subiendo imagen...</div>}
      {error && <div className="text-danger small mt-1">{error}</div>}
      {valor && (
        <div className="mt-2">
          <img src={urlImagen(valor, tipo)} alt="Vista previa" className="rounded"
            style={{ maxHeight: 120 }} />
          <div>
            <button type="button" className="btn btn-sm btn-outline-danger mt-1"
              onClick={() => onCambio('')}>
              Quitar imagen
            </button>
          </div>
        </div>
      )}
    </div>
  )
}