import AdminChat from '@/maison/components/admin/AdminChat';
import { hasAI } from '@/maison/lib/env';

export default function Asistente() {
  return (
    <>
      <div className="top"><div><h1>Asistente IA</h1><p>Pregúntale por tu agenda, ingresos, clientes y equipo. También puede agendar o cancelar citas, siempre pidiéndote confirmación.</p></div></div>
      {!hasAI() && <div className="demo">Agrega DEEPSEEK_API_KEY en las variables de entorno de Vercel para activarlo.</div>}
      <AdminChat />
    </>
  );
}
