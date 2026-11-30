// Fondo de espacio para la demo: tres capas de estrellas en CSS que mueve la tarjeta de video.
// No usa JavaScript ni canvas, así que no le quita fluidez al scroll.
export default function Espacio() {
  return (
    <div className="espacio" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  )
}
