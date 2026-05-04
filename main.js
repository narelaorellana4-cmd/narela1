// State management
let currentDate = new Date();
let selectedDate = null;
let selectedSlot = null;

// Configuration
const WORKING_HOURS = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', 
    '11:00', '11:30', '15:00', '15:30', '16:00', '16:30', 
    '17:00', '17:30', '18:00'
];

const WHATSAPP_NUMBER = '5438554115373';

// DOM Elements
const calendarBody = document.getElementById('calendar-body');
const currentMonthDisplay = document.getElementById('current-month');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const slotsContainer = document.getElementById('slots-container');
const selectedDateDisplay = document.getElementById('selected-date-display');
const bookingModal = document.getElementById('booking-modal');
const successModal = document.getElementById('success-modal');
const bookingForm = document.getElementById('booking-form');
const closeModal = document.getElementById('close-modal');

/**
 * Initialize the application
 */
function init() {
    renderCalendar();
    setupEventListeners();
}

/**
 * Render the interactive calendar
 */
function renderCalendar() {
    calendarBody.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Set header
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    currentMonthDisplay.textContent = `${monthNames[month]} ${year}`;
    
    // Get first day of month and total days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Fill empty slots for previous month
    for (let i = 0; i < firstDay; i++) {
        const emptyDiv = document.createElement('div');
        emptyDiv.classList.add('calendar-day', 'empty');
        calendarBody.appendChild(emptyDiv);
    }
    
    // Fill days of current month
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.classList.add('calendar-day');
        dayDiv.textContent = day;
        
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        if (selectedDate === dateStr) {
            dayDiv.classList.add('active');
        }
        
        // Check if today
        const today = new Date();
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            dayDiv.classList.add('today');
        }

        dayDiv.onclick = () => selectDate(dateStr, dayDiv);
        calendarBody.appendChild(dayDiv);
    }
}

/**
 * Handle date selection
 */
async function selectDate(dateStr, element) {
    selectedDate = dateStr;
    selectedSlot = null;
    
    // UI Update
    document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('active'));
    element.classList.add('active');
    
    const [y, m, d] = dateStr.split('-');
    selectedDateDisplay.textContent = `${d}/${m}/${y}`;
    
    // Fetch availability from Supabase
    renderSlots(dateStr);
}

/**
 * Render time slots with availability status
 */
async function renderSlots(date) {
    slotsContainer.innerHTML = '<p class="empty-state">Cargando horarios...</p>';
    
    try {
        const occupiedSlots = await getOccupiedSlots(date);
        slotsContainer.innerHTML = '';
        
        WORKING_HOURS.forEach(time => {
            const slotDiv = document.createElement('div');
            slotDiv.classList.add('slot');
            slotDiv.textContent = time;
            
            const isOccupied = occupiedSlots.includes(time + ':00') || occupiedSlots.includes(time);
            
            if (isOccupied) {
                slotDiv.classList.add('occupied');
                slotDiv.title = 'Este turno ya está ocupado';
            } else {
                slotDiv.classList.add('available');
                slotDiv.onclick = () => selectSlot(time, slotDiv);
            }
            
            slotsContainer.appendChild(slotDiv);
        });
    } catch (err) {
        slotsContainer.innerHTML = '<p class="empty-state">Error al cargar disponibilidad. Verifica las credenciales de Supabase.</p>';
        console.error(err);
    }
}

/**
 * Handle slot selection
 */
function selectSlot(time, element) {
    selectedSlot = time;
    
    document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
    element.classList.add('selected');
    
    // Open Booking Modal
    document.getElementById('modal-summary').textContent = `Reserva para el ${selectedDate.split('-').reverse().join('/')} a las ${time} hs`;
    bookingModal.classList.add('show');
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
    prevMonthBtn.onclick = () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    };
    
    nextMonthBtn.onclick = () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    };
    
    closeModal.onclick = () => {
        bookingModal.classList.remove('show');
    };
    
    bookingForm.onsubmit = async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('client-name').value;
        const phone = document.getElementById('client-phone').value;
        
        const appointmentData = {
            date: selectedDate,
            time: selectedSlot,
            name: name,
            phone: phone
        };
        
        try {
            // 1. Guardar en Supabase
            await createAppointment(appointmentData);
            
            // 2. Enviar WhatsApp
            sendWhatsAppMessage(appointmentData);
            
            // 3. Show Success
            bookingModal.classList.remove('show');
            successModal.classList.add('show');
            
            // 4. Refresh Slots
            renderSlots(selectedDate);
            
        } catch (err) {
            alert('Hubo un error al agendar el turno: ' + err.message);
        }
    };
    
    document.getElementById('finish-btn').onclick = () => {
        successModal.classList.remove('show');
    };

    window.onclick = (e) => {
        if (e.target === bookingModal) bookingModal.classList.remove('show');
        if (e.target === successModal) successModal.classList.remove('show');
    };
}

/**
 * Generate and open WhatsApp message link
 */
function sendWhatsAppMessage(data) {
    const text = `*COMPROBANTE DE TURNO - TURNOS SALUD*%0A%0A` +
                 `*Paciente:* ${data.name}%0A` +
                 `*Fecha:* ${data.date.split('-').reverse().join('/')}%0A` +
                 `*Hora:* ${data.time} hs%0A` +
                 `*Estado:* Confirmado%0A%0A` +
                 `_Gracias por confiar en nosotros._`;
    
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
    window.open(url, '_blank');
}

// Start
init();
