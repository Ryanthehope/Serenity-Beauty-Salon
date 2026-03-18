import { SUPABASE_URL, SUPABASE_ANON_KEY, BOOKINGS_TABLE } from './supabase-config.js';

// Initialize Supabase client
// Using CDN version for simplicity - in production, install via npm
const supabaseClient = {
    url: SUPABASE_URL,
    key: SUPABASE_ANON_KEY,
    
    async insertBooking(data) {
        const response = await fetch(`${this.url}/rest/v1/${BOOKINGS_TABLE}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': this.key,
                'Authorization': `Bearer ${this.key}`,
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create booking');
        }
        
        return await response.json();
    }
};

// Set minimum date to today
document.addEventListener('DOMContentLoaded', function() {
    const dateInput = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
    
    // Pre-select service if passed in URL
    const urlParams = new URLSearchParams(window.location.search);
    const serviceParam = urlParams.get('service');
    if (serviceParam) {
        const serviceSelect = document.getElementById('service');
        // Map service names to select values
        const serviceMap = {
            'facials': 'facial-basic',
            'nails': 'manicure',
            'waxing': 'waxing-legs',
            'massage': 'massage-swedish'
        };
        if (serviceMap[serviceParam]) {
            serviceSelect.value = serviceMap[serviceParam];
        }
    }
});

// Handle form submission
document.getElementById('bookingForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const successMessage = document.getElementById('successMessage');
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    // Hide previous messages
    successMessage.classList.add('hidden');
    errorMessage.classList.add('hidden');
    
    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';
    
    // Get form data
    const formData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        service: document.getElementById('service').value,
        date: document.getElementById('date').value,
        time: document.getElementById('time').value,
        notes: document.getElementById('notes').value,
        status: 'pending'
    };
    
    try {
        // Check if Supabase is configured
        if (SUPABASE_URL.includes('YOUR_PROJECT_ID')) {
            throw new Error('Supabase is not configured. Please update supabase-config.js with your project credentials.');
        }
        
        // Submit to Supabase
        const result = await supabaseClient.insertBooking(formData);
        
        // Show success message
        successMessage.classList.remove('hidden');
        
        // Reset form
        document.getElementById('bookingForm').reset();
        
        // Scroll to success message
        successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Optional: Send confirmation email via Supabase Edge Function
        // await sendConfirmationEmail(formData);
        
    } catch (error) {
        console.error('Booking error:', error);
        errorText.textContent = error.message || 'Something went wrong. Please try again or call us at 0161 234 5678.';
        errorMessage.classList.remove('hidden');
        errorMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
        // Re-enable submit button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Booking';
    }
});

// Validate phone number format (basic UK mobile validation)
document.getElementById('phone').addEventListener('blur', function() {
    const phone = this.value.replace(/\s/g, '');
    const ukMobileRegex = /^(\+44|0)?7\d{9}$/;
    
    if (phone && !ukMobileRegex.test(phone)) {
        this.setCustomValidity('Please enter a valid UK mobile number (e.g., 07XXX XXXXXX)');
    } else {
        this.setCustomValidity('');
    }
});

// Prevent booking in the past
document.getElementById('date').addEventListener('change', function() {
    const selectedDate = new Date(this.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
        this.setCustomValidity('Please select a future date');
    } else {
        this.setCustomValidity('');
    }
});

// Optional: Check availability for selected date/time
async function checkAvailability(date, time) {
    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/${BOOKINGS_TABLE}?date=eq.${date}&time=eq.${time}&select=id`,
            {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
                }
            }
        );
        
        const bookings = await response.json();
        return bookings.length === 0; // Returns true if time slot is available
    } catch (error) {
        console.error('Error checking availability:', error);
        return true; // Assume available if check fails
    }
}

// Optional: Email confirmation function (requires Supabase Edge Function)
/*
async function sendConfirmationEmail(bookingData) {
    try {
        await fetch(`${SUPABASE_URL}/functions/v1/send-booking-confirmation`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
            },
            body: JSON.stringify(bookingData)
        });
    } catch (error) {
        console.error('Failed to send confirmation email:', error);
        // Don't throw - booking is still successful even if email fails
    }
}
*/
