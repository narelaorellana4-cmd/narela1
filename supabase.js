// Configuración de Supabase
// REEMPLAZAR con tus credenciales reales
const SUPABASE_URL = 'https://vtlxojpxzjrdvnbblgln.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_WKiXbbIaq8gLjD_w3f8h3g_h7HDPPMM';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Obtiene los turnos ya ocupados para una fecha específica
 */
async function getOccupiedSlots(date) {
    const { data, error } = await supabaseClient
        .from('appointments')
        .select('appointment_time')
        .eq('appointment_date', date)
        .eq('status', 'booked');

    if (error) {
        console.error('Error al obtener turnos:', error);
        return [];
    }
    return data.map(item => item.appointment_time);
}

/**
 * Crea un nuevo turno en la base de datos
 */
async function createAppointment(appointmentData) {
    const { data, error } = await supabaseClient
        .from('appointments')
        .insert([
            {
                appointment_date: appointmentData.date,
                appointment_time: appointmentData.time,
                client_name: appointmentData.name,
                client_phone: appointmentData.phone
            }
        ]);

    if (error) {
        throw error;
    }
    return data;
}
