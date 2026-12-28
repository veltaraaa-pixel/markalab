export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'no_show' | 'cancelled';

export interface Service { id: string; slug: string; name: string; description: string; duration_min: number; price_mxn: number; image_id: string | null; keywords: string[]; sort: number; active: boolean }
export interface Staff { id: string; name: string; specialty: string; image_id: string | null; email: string | null; sort: number; active: boolean }
export interface BusinessHour { weekday: number; open_time: string | null; close_time: string | null }
export interface Client { id: string; name: string; phone: string; email: string | null; notes: string; created_at: string }
export interface Booking {
  id: string; client_id: string; service_id: string; staff_id: string; starts_at: string; ends_at: string;
  status: BookingStatus; source: string; price_mxn: number; notes: string; manage_token: string;
  google_event_id: string | null; reminder_sent_at: string | null; created_at: string;
}
export interface BookingFull extends Booking { client: Client; service: Service; staff: Staff }

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Por confirmar', confirmed: 'Confirmada', completed: 'Completada', no_show: 'No asistió', cancelled: 'Cancelada',
};
