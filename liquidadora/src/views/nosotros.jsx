import { Link } from 'react-router-dom'

const pasos = [
  { titulo: 'Seleccionamos', texto: 'Productos útiles, confiables y con buena relación precio-calidad.' },
  { titulo: 'Ordenamos', texto: 'Mantenemos una despensa clara para que encuentres todo fácilmente.' },
  { titulo: 'Preparamos', texto: 'Cuidamos cada producto al armar tu compra.' },
  { titulo: 'Entregamos', texto: 'Coordinamos una entrega rápida y cercana.' },
]

const valores = [
  { numero: '01', titulo: 'Cercanía', texto: 'Conocemos a nuestros clientes y escuchamos lo que realmente necesitan.' },
  { numero: '02', titulo: 'Precio justo', texto: 'Buscamos alternativas convenientes sin renunciar a la buena calidad.' },
  { numero: '03', titulo: 'Confianza', texto: 'Somos transparentes, responsables y cuidamos cada pedido como propio.' },
  { numero: '04', titulo: 'Comunidad', texto: 'Queremos crecer junto al barrio y ser parte de su vida cotidiana.' },
]

const cifras = [
  { valor: '100%', etiqueta: 'Despacho local' },
  { valor: '+30%', etiqueta: 'Ahorro en liquidaciones' },
  { valor: '24 h', etiqueta: 'Respuesta a tus consultas' },
]

export function PasoTrabajo({ titulo, texto }) {
  return (
    <div className="lb-paso">
      <h3>{titulo}</h3>
      <p>{texto}</p>
    </div>
  )
}

export function TarjetaValor({ numero, titulo, texto }) {
  return (
    <div className="lb-valor">
      <span className="lb-valor-num">{numero}</span>
      <h3>{titulo}</h3>
      <p>{texto}</p>
    </div>
  )
}

export default function Nosotros() {
  return (
    <div className="background lb-nosotros">
      
      <section className="lb-nos-hero container">
        <span className="lb-eyebrow">Quiénes somos</span>
        <h1 className="lb-nos-titulo">Tu almacén de confianza, con precios que se sienten.</h1>
        <p className="lb-nos-lead">
          Somos Liquidadora LB: un negocio cercano que reúne productos esenciales para el hogar y los
          ofrece a precios justos, aprovechando liquidaciones y fechas cercanas de vencimiento sin
          sacrificar calidad.
        </p>
        <div className="lb-cifras">
          {cifras.map((c) => (
            <div key={c.etiqueta}>
              <strong>{c.valor}</strong>
              <span>{c.etiqueta}</span>
            </div>
          ))}
        </div>
      </section>

      
      <section className="lb-nos-oscuro">
        <div className="container">
          <span className="lb-eyebrow lb-eyebrow-claro">Así trabajamos</span>
          <h2 className="lb-nos-h2">
            De nuestra bodega <br />
            directo a tu mesa.
          </h2>
          <div className="lb-pasos">
            {pasos.map((p) => (
              <PasoTrabajo key={p.titulo} {...p} />
            ))}
          </div>
        </div>
      </section>

     
      <section className="container lb-nos-valores">
        <div className="text-center mb-5">
          <span className="lb-eyebrow lb-eyebrow-verde">Lo que nos mueve</span>
          <h2 className="lb-nos-h2 lb-h2-oscuro">Nuestros valores</h2>
        </div>
        <div className="lb-valores-grid">
          {valores.map((v) => (
            <TarjetaValor key={v.numero} {...v} />
          ))}
        </div>
      </section>

      <section className="container pb-5">
        <div className="lb-cta-banner lb-cta-flex">
          <img src="/img/logo-lb.jpeg" alt="Liquidadora LB" className="lb-cta-logo" />
          <div className="lb-cta-texto">
            <span className="lb-eyebrow">¿Necesitas abastecer tu hogar?</span>
            <h2>Estamos listos para atenderte.</h2>
          </div>
          <Link to="/productos" className="btn btn-lb-primary lb-cta-btn">
            Ver productos <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
