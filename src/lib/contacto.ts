// Datos de contacto que se usan en varias páginas (un solo lugar para cambiarlos).
export const WHATSAPP_NUMERO = '525611232604'

// El diagnóstico gratuito se agenda por WhatsApp: ahí lo recibe el sistema de agenda de MarkaLab.
export const DIAGNOSTICO_URL = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(
  'Hola MarkaLab, quiero agendar mi diagnóstico gratuito.'
)}`

export const CORREO = 'marketing@markalab.com.mx'
