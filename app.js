document.addEventListener('DOMContentLoaded', () => {
    renderCars(carData);
    populateCarSelect();
    setupDateConstraints();
    renderMaintenanceAlerts();
    updateAuthUI();
});

function updateAuthUI() {
    const authBtns = document.getElementById('auth-buttons');
    const userProfile = document.getElementById('user-profile');
    const userName = document.getElementById('user-name');
    const adminLink = document.getElementById('admin-link');

    if (currentUser) {
        if (authBtns) authBtns.style.display = 'none';
        if (userProfile) userProfile.style.display = 'flex';
        if (userName) userName.textContent = currentUser.name;
        if (currentUser.role === 'admin' && adminLink) adminLink.style.display = 'block';
    }
}

function setupDateConstraints() {
    const startInput = document.getElementById('pickup-date');
    const endInput = document.getElementById('return-date');
    if (!startInput) return;

    const today = new Date().toISOString().split('T')[0];
    startInput.setAttribute('min', today);
    
    startInput.addEventListener('change', () => {
        endInput.setAttribute('min', startInput.value);
    });
}

function renderCars(cars) {
    const grid = document.getElementById('car-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    cars.forEach(car => {
        const card = document.createElement('div');
        card.className = `car-card fade-in ${car.status !== 'available' ? 'rented' : ''}`;
        card.innerHTML = `
            <div class="car-img">
                <img src="${car.image}" alt="${car.name}">
                ${car.status !== 'available' ? '<div class="status-badge">Rented</div>' : ''}
            </div>
            <div class="car-info">
                <span class="car-tag">${car.tag}</span>
                <h3>${car.name} <small>(${car.plate})</small></h3>
                <div class="car-stats">
                    <span>⛽ ${car.fuel}</span>
                    <span>⚙️ ${car.trans}</span>
                </div>
                <div class="car-price">
                    <div class="price">Rs. ${car.pricePerDay.toLocaleString()} <span>/ day</span></div>
                    <button class="btn btn-primary" onclick="openBooking('${car.name}')" ${car.status !== 'available' ? 'disabled' : ''}>
                        ${car.status === 'available' ? 'Book Now' : 'Not Available'}
                    </button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function openBooking(carName) {
    toggleBookingModal();
    if (carName) {
        document.getElementById('modal-car-select').value = carName;
        updateEstimate();
    }
}

function updateEstimate() {
    const carName = document.getElementById('modal-car-select').value;
    const start = document.getElementById('modal-start-date').value;
    const end = document.getElementById('modal-end-date').value;
    
    if (carName && start && end) {
        const car = carData.find(c => c.name === carName);
        const days = calculateDays(start, end);
        let total = car.pricePerDay * days;
        let discountNote = "";

        if (days >= 30) {
            const discount = car.monthlyDiscount;
            total = total * (1 - (discount / 100));
            discountNote = `(${discount}% monthly discount applied)`;
        }

        document.getElementById('price-estimate').innerHTML = `
            Estimate: <strong>Rs. ${total.toLocaleString()}</strong> for ${days} days ${discountNote}
        `;
    }
}

function toggleBookingModal() {
    const modal = document.getElementById('booking-modal');
    modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
}

// Booking Form Logic
document.getElementById('booking-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('booking-submit-btn');
    const originalText = submitBtn ? submitBtn.innerText : "තහවුරු කරන්න";
    
    // Simulate Payment Processing
    if (submitBtn) {
        submitBtn.innerText = "ගෙවීම් සිදුකරමින් පවතී... (Processing Payment)";
        submitBtn.disabled = true;
    }
    
    setTimeout(() => {
        const carName = document.getElementById('modal-car-select').value;
        const booking = {
            id: Date.now(),
            customerName: e.target[0].value,
            phone: e.target[1].value,
            carName: carName,
            startDate: document.getElementById('modal-start-date').value,
            endDate: document.getElementById('modal-end-date').value,
            deposit: parseFloat(document.getElementById('modal-deposit').value) || 0,
            paymentStatus: "Paid",
            paymentMethod: "Online Card"
        };
        
        addBooking(booking);
        
        // Update car status to 'rented'
        const car = carData.find(c => c.name === carName);
        updateVehicleStatus(car.id, 'rented');
        
        simulateSMS(booking.phone, `ආයුබෝවන් ${booking.customerName}, ඔබගේ ${car.name} වාහනය සාර්ථකව වෙන්කරවා ගත්තා. ස්තූතියි! - Alta Rent Car`);
        
        alert('සාර්ථකයි! ඔබගේ ගෙවීම් ලබාගත්තා. වාහනය වෙන්කරවා ගැනීම තහවුරුයි.');
        location.reload();
    }, 2000);
});

function simulateSMS(phone, message) {
    const sms = document.createElement('div');
    sms.className = 'sms-simulation';
    sms.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 5px;">Alta Rent Car (SMS)</div>
        <div style="font-size: 0.85rem;">To: ${phone}</div>
        <div style="margin-top: 10px;">${message}</div>
    `;
    document.body.appendChild(sms);
    setTimeout(() => sms.classList.add('active'), 100);
    setTimeout(() => {
        sms.classList.remove('active');
        setTimeout(() => sms.remove(), 500);
    }, 6000);
}

function renderMaintenanceAlerts() {
    const alerts = getMaintenanceAlerts();
    const alertBox = document.getElementById('maintenance-alerts');
    if (!alertBox) return;

    if (alerts.length > 0) {
        // Group by car to avoid multiple lines for same car on public view
        const uniqueCars = [...new Set(alerts.map(a => a.car.name))];
        alertBox.innerHTML = uniqueCars.map(carName => `
            <div class="alert-item">
                ⚠️ <strong>${carName}</strong>: Maintenance/Payment due soon!
            </div>
        `).join('');
    }
function populateCarSelect() {
    const select = document.getElementById('modal-car-select');
    if (!select) return;
    
    select.innerHTML = '<option value="" disabled selected>Select a car</option>';
    carData.forEach(car => {
        if (car.status === 'available') {
            const option = document.createElement('option');
            option.value = car.name;
            option.textContent = `${car.name} (${car.plate})`;
            select.appendChild(option);
        }
    });
}
