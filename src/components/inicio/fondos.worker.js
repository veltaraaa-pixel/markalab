/* eslint-disable */
// v9.4 · Hilo aparte para dibujar los fondos animados del inicio. La página le pasa los lienzos (OffscreenCanvas)
// y le avisa cuándo cambian de tamaño o entran/salen de pantalla. Aquí corre el bucle de dibujo.
import { crearMotor } from './motor'

var motor = null, t0 = 0, quieto = false
var pedir = self.requestAnimationFrame ? self.requestAnimationFrame.bind(self) : function (f) { return setTimeout(function () { f(performance.now()) }, 16) }

function cuadro(ahora) {
  if (!motor) return
  motor.cuadro((ahora - t0) / 1000)
  if (!quieto) pedir(cuadro)
}

self.onmessage = function (e) {
  var d = e.data
  if (d.tipo === 'inicio') {
    quieto = !!d.quieto
    motor = crearMotor(d.lienzos, d.dpr, function (w, h) { return new OffscreenCanvas(w, h) })
    d.lienzos.forEach(function (l) { if (l.dpr) motor.mensaje({ tipo: 'tam', id: l.id, w: l.c.width, h: l.c.height, dpr: l.dpr }) })
    t0 = performance.now()
    pedir(cuadro)
    return
  }
  if (motor) {
    motor.mensaje(d)
    if (quieto && d.tipo === 'ver' && d.v) motor.cuadro(0)
  }
}
