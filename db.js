// Enhanced Data Structures for Alta Rent Car

// 1. Vehicle Fleet
let carData = JSON.parse(localStorage.getItem('alta_fleet')) || [
    {
        id: 1,
        name: "Toyota Aqua",
        plate: "WP CAS-1234",
        type: "compact",
        fuel: "Hybrid",
        trans: "Auto",
        pricePerDay: 8500,
        pricePerKm: 50,
        monthlyDiscount: 20, // 20% discount for 30+ days
        image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=800",
        status: "available", // available, rented, maintenance
        nextService: "2026-05-15",
        insuranceExpiry: "2026-12-20",
        licenseExpiry: "2026-05-10",
        financeExpiry: "2026-05-05",
        lastMileage: 45000,
        lastTireChangeMileage: 10000,
        lat: 6.9271, // Colombo
        lng: 79.8612,
        maintenanceHistory: [
            { date: "2026-01-10", type: "Service", cost: 12000, desc: "Full Service & Oil change" }
        ],
        damageLog: [],
        tag: "ජනප්‍රියම"
    },
    {
        id: 2,
        name: "BMW 520d",
        plate: "WP CAL-5678",
        type: "luxury",
        fuel: "Diesel",
        trans: "Auto",
        pricePerDay: 25000,
        pricePerKm: 150,
        monthlyDiscount: 15,
        image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=800",
        status: "available",
        nextService: "2026-06-10",
        insuranceExpiry: "2026-11-05",
        licenseExpiry: "2026-06-20",
        financeExpiry: "2026-05-10",
        lastMileage: 12000,
        lastTireChangeMileage: 0,
        lat: 6.8483, // Dehiwala
        lng: 79.8658,
        maintenanceHistory: [
            { date: "2026-02-15", type: "Repair", cost: 45000, desc: "Brake pad replacement" }
        ],
        damageLog: [{ date: "2026-03-01", desc: "Minor scratch on left rear door", severity: "Low" }],
        tag: "Luxury"
    }
];

// 2. Customers
let customerData = JSON.parse(localStorage.getItem('alta_customers')) || [];

// 3. Bookings
let bookings = JSON.parse(localStorage.getItem('alta_bookings')) || [];

// 4. Users & Auth
let users = JSON.parse(localStorage.getItem('alta_users')) || [
    { username: "admin", password: "123", role: "admin", name: "Administrator" },
    { username: "user", password: "123", role: "customer", name: "Regular User" }
];

let currentUser = JSON.parse(sessionStorage.getItem('alta_session')) || null;

// --- Database Operations ---

function saveToStorage() {
    localStorage.setItem('alta_fleet', JSON.stringify(carData));
    localStorage.setItem('alta_customers', JSON.stringify(customerData));
    localStorage.setItem('alta_bookings', JSON.stringify(bookings));
    localStorage.setItem('alta_users', JSON.stringify(users));
    localStorage.setItem('alta_expenses', JSON.stringify(expenses));
}

function login(identifier, password) {
    const user = users.find(u => (u.username === identifier || u.mobile === identifier) && u.password === password);
    if (user) {
        currentUser = user;
        sessionStorage.setItem('alta_session', JSON.stringify(user));
        return true;
    }
    return false;
}

function register(name, mobile, password) {
    if (users.find(u => u.mobile === mobile)) {
        return { success: false, message: "මෙම දුරකථන අංකය දැනටමත් ලියාපදිංචි වී ඇත." };
    }
    
    const newUser = {
        username: mobile, // Mobile is used as username for customers
        mobile: mobile,
        password: password,
        name: name,
        role: "customer"
    };
    
    users.push(newUser);
    saveToStorage();
    return { success: true };
}

function logout() {
    currentUser = null;
    sessionStorage.removeItem('alta_session');
    window.location.href = 'login.html';
}

function checkAdmin() {
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = 'login.html';
    }
}

function addVehicle(vehicle) {
    carData.push(vehicle);
    saveToStorage();
}

function updateVehicleStatus(id, status) {
    const car = carData.find(c => c.id === id);
    if (car) {
        car.status = status;
        saveToStorage();
    }
}

function deleteVehicle(id) {
    carData = carData.filter(c => c.id !== id);
    saveToStorage();
}

function addBooking(booking) {
    // Dynamic Pricing Logic
    const days = calculateDays(booking.startDate, booking.endDate);
    const car = carData.find(c => c.name === booking.carName);
    let price = car.pricePerDay * days;
    
    if (days >= 30) {
        price = price * (1 - (car.monthlyDiscount / 100));
    }
    
    booking.totalPrice = price;
    booking.status = "confirmed";
    booking.startMileage = car.lastMileage || 0;
    
    bookings.push(booking);
    saveToStorage();
}

function calculateDays(start, end) {
    const s = new Date(start);
    const e = new Date(end);
    const diff = e - s;
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) || 1;
}

// Utility to check maintenance
function getMaintenanceAlerts() {
    const today = new Date();
    const alerts = [];
    
    carData.forEach(car => {
        const serviceDate = new Date(car.nextService);
        const insuranceDate = new Date(car.insuranceExpiry);
        const licenseDate = car.licenseExpiry ? new Date(car.licenseExpiry) : null;
        const financeDate = car.financeExpiry ? new Date(car.financeExpiry) : null;
        
        const daysToService = Math.ceil((serviceDate - today) / (1000 * 60 * 60 * 24));
        const daysToInsurance = Math.ceil((insuranceDate - today) / (1000 * 60 * 60 * 24));
        const daysToLicense = licenseDate ? Math.ceil((licenseDate - today) / (1000 * 60 * 60 * 24)) : 999;
        const daysToFinance = financeDate ? Math.ceil((financeDate - today) / (1000 * 60 * 60 * 24)) : 999;

        if (daysToService <= 7) {
            alerts.push({ car, type: 'Service', days: daysToService, date: car.nextService });
        }
        if (daysToInsurance <= 14) {
            alerts.push({ car, type: 'Insurance', days: daysToInsurance, date: car.insuranceExpiry });
        }
        if (daysToLicense <= 14) {
            alerts.push({ car, type: 'License', days: daysToLicense, date: car.licenseExpiry });
        }
        if (daysToFinance <= 7) {
            alerts.push({ car, type: 'Finance', days: daysToFinance, date: car.financeExpiry });
        }
        
        // Tire Alert (e.g., every 40,000 km)
        const kmSinceTires = car.lastMileage - (car.lastTireChangeMileage || 0);
        if (kmSinceTires >= 35000) {
            alerts.push({ car, type: 'Tires', days: 0, date: `${40000 - kmSinceTires} km left`, km: kmSinceTires });
        }
    });
    
    return alerts;
}

function saveToStorage() {
    localStorage.setItem('alta_cars', JSON.stringify(carData));
    localStorage.setItem('alta_customers', JSON.stringify(customerData));
    localStorage.setItem('alta_bookings', JSON.stringify(bookings));
    localStorage.setItem('alta_users', JSON.stringify(users));
    localStorage.setItem('alta_expenses', JSON.stringify(expenses));
}

let expenses = JSON.parse(localStorage.getItem('alta_expenses')) || [
    { id: 1, date: "2026-04-01", category: "Rent", amount: 50000, desc: "Office Rent - April" },
    { id: 2, date: "2026-04-05", category: "Salary", amount: 35000, desc: "Staff Salary - Sunil" },
    { id: 3, date: "2026-04-10", category: "Utility", amount: 12000, desc: "Electricity Bill" }
];

function addExpense(expense) {
    expense.id = Date.now();
    expenses.push(expense);
    saveToStorage();
}
