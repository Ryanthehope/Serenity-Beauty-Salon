import { SUPABASE_URL, SUPABASE_ANON_KEY, BOOKINGS_TABLE } from './supabase-config.js';

// Supabase client for fetching bookings
const supabaseClient = {
    url: SUPABASE_URL,
    key: SUPABASE_ANON_KEY,
    
    async getBookings(filters = {}) {
        let url = `${this.url}/rest/v1/${BOOKINGS_TABLE}?order=created_at.desc`;
        
        // Add filters if provided
        if (filters.date) {
            url += `&date=eq.${filters.date}`;
        }
        if (filters.status) {
            url += `&status=eq.${filters.status}`;
        }
        
        const response = await fetch(url, {
            headers: {
                'apikey': this.key,
                'Authorization': `Bearer ${this.key}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch bookings');
        }
        
        return await response.json();
    },
    
    async updateBookingStatus(id, status) {
        const response = await fetch(`${this.url}/rest/v1/${BOOKINGS_TABLE}?id=eq.${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'apikey': this.key,
                'Authorization': `Bearer ${this.key}`,
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({ status })
        });
        
        if (!response.ok) {
            throw new Error('Failed to update booking status');
        }
        
        return await response.json();
    }
};

// Service name mapping
const serviceNames = {
    'facial-basic': 'Basic Facial',
    'facial-deluxe': 'Deluxe Facial',
    'facial-anti-aging': 'Anti-Aging Facial',
    'manicure': 'Manicure',
    'pedicure': 'Pedicure',
    'gel-nails': 'Gel Nails',
    'nail-art': 'Nail Art',
    'waxing-legs': 'Leg Waxing',
    'waxing-arms': 'Arm Waxing',
    'waxing-bikini': 'Bikini Waxing',
    'waxing-brazilian': 'Brazilian Waxing',
    'massage-swedish': 'Swedish Massage',
    'massage-deep-tissue': 'Deep Tissue Massage',
    'massage-aromatherapy': 'Aromatherapy Massage'
};

// Load bookings on page load
document.addEventListener('DOMContentLoaded', function() {
    loadBookings();
});

// Load bookings function
window.loadBookings = async function() {
    const loadingState = document.getElementById('loadingState');
    const errorState = document.getElementById('errorState');
    const errorStateText = document.getElementById('errorStateText');
    const tableContainer = document.getElementById('bookingsTableContainer');
    const tableBody = document.getElementById('bookingsTableBody');
    const emptyState = document.getElementById('emptyState');
    
    // Show loading state
    loadingState.style.display = 'block';
    errorState.classList.add('hidden');
    tableContainer.classList.add('hidden');
    
    try {
        // Check if Supabase is configured
        if (SUPABASE_URL.includes('YOUR_PROJECT_ID')) {
            throw new Error('Supabase is not configured. Please update supabase-config.js with your project credentials.');
        }
        
        // Get filter values
        const filters = {};
        const dateFilter = document.getElementById('filterDate').value;
        const statusFilter = document.getElementById('filterStatus').value;
        
        if (dateFilter) filters.date = dateFilter;
        if (statusFilter) filters.status = statusFilter;
        
        // Fetch bookings
        const bookings = await supabaseClient.getBookings(filters);
        
        // Hide loading state
        loadingState.style.display = 'none';
        
        // Show table
        tableContainer.classList.remove('hidden');
        
        // Clear existing rows
        tableBody.innerHTML = '';
        
        if (bookings.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
            
            // Populate table
            bookings.forEach(booking => {
                const row = createBookingRow(booking);
                tableBody.appendChild(row);
            });
        }
        
    } catch (error) {
        console.error('Error loading bookings:', error);
        loadingState.style.display = 'none';
        errorStateText.textContent = error.message;
        errorState.classList.remove('hidden');
    }
};

// Create table row for a booking
function createBookingRow(booking) {
    const row = document.createElement('tr');
    
    // Format date
    const bookingDate = new Date(booking.date).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
    
    // Format created timestamp
    const createdDate = new Date(booking.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // Get service name
    const serviceName = serviceNames[booking.service] || booking.service;
    
    row.innerHTML = `
        <td style="font-weight: 600;">#${booking.id}</td>
        <td>
            <strong>${bookingDate}</strong><br>
            <span style="color: var(--text-light); font-size: 0.9rem;">${booking.time}</span>
        </td>
        <td>${escapeHtml(booking.name)}</td>
        <td>
            <a href="mailto:${escapeHtml(booking.email)}" style="color: var(--primary-color); display: block; margin-bottom: 0.25rem;">${escapeHtml(booking.email)}</a>
            <a href="tel:${escapeHtml(booking.phone)}" style="color: var(--text-light); font-size: 0.9rem;">${escapeHtml(booking.phone)}</a>
        </td>
        <td>${serviceName}</td>
        <td>
            <select onchange="updateStatus(${booking.id}, this.value)" class="status-badge status-${booking.status}"
                    style="border: none; background: transparent; font-weight: 600; cursor: pointer; padding: 4px;">
                <option value="pending" ${booking.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="confirmed" ${booking.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="cancelled" ${booking.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
        </td>
        <td style="max-width: 200px; word-wrap: break-word;">${escapeHtml(booking.notes) || '—'}</td>
        <td style="color: var(--text-light); font-size: 0.9rem;">${createdDate}</td>
    `;
    
    return row;
}

// Update booking status
window.updateStatus = async function(bookingId, newStatus) {
    try {
        await supabaseClient.updateBookingStatus(bookingId, newStatus);
        
        // Show brief success feedback
        const row = event.target.closest('tr');
        row.style.backgroundColor = '#d4edda';
        setTimeout(() => {
            row.style.backgroundColor = '';
        }, 1000);
        
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Failed to update booking status. Please try again.');
        loadBookings(); // Reload to reset the select element
    }
};

// Clear filters
window.clearFilters = function() {
    document.getElementById('filterDate').value = '';
    document.getElementById('filterStatus').value = '';
    loadBookings();
};

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Auto-refresh bookings every 30 seconds
setInterval(() => {
    loadBookings();
}, 30000);
