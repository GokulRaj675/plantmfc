// Dashboard JavaScript
let voltageChart, currentChart, moistureChart, powerChart;
let voltageData = [], currentData = [], moistureData = [], powerData = [];
let timestampData = [];
const MAX_DATA_POINTS = 50;
const FIXED_CURRENT_A = 0.8; // fixed converter/output current in Amperes

// Helper functions to persist data across page navigation
function saveChartData() {
    sessionStorage.setItem('voltageData', JSON.stringify(voltageData));
    sessionStorage.setItem('currentData', JSON.stringify(currentData));
    sessionStorage.setItem('moistureData', JSON.stringify(moistureData));
    sessionStorage.setItem('powerData', JSON.stringify(powerData));
    sessionStorage.setItem('timestampData', JSON.stringify(timestampData));
}

function loadChartData() {
    const stored = {
        voltageData: sessionStorage.getItem('voltageData'),
        currentData: sessionStorage.getItem('currentData'),
        moistureData: sessionStorage.getItem('moistureData'),
        powerData: sessionStorage.getItem('powerData'),
        timestampData: sessionStorage.getItem('timestampData')
    };
    
    if (stored.voltageData) voltageData = JSON.parse(stored.voltageData);
    if (stored.currentData) currentData = JSON.parse(stored.currentData);
    if (stored.moistureData) moistureData = JSON.parse(stored.moistureData);
    if (stored.powerData) powerData = JSON.parse(stored.powerData);
    if (stored.timestampData) timestampData = JSON.parse(stored.timestampData);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication
    const token = localStorage.getItem('plantToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    
    const plantId = localStorage.getItem('plantId');
    
    // Load persisted data first
    loadChartData();
    
    // Set plant ID display on any page that has it
    const plantIdElements = document.querySelectorAll('#plantIdDisplay');
    plantIdElements.forEach(el => {
        el.textContent = plantId || 'Unknown';
    });
    
    // Set plant ID in settings page if it exists
    const settingsPlantIdEl = document.getElementById('settingsPlantId');
    if (settingsPlantIdEl) {
        settingsPlantIdEl.textContent = plantId || 'Unknown';
    }
    
    // Setup navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            saveChartData(); // Save before navigating
            navigateToPage(page);
        });
    });
    
    // Setup logout - works on any page that has the button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.clear();
            sessionStorage.clear();
            window.location.href = 'index.html';
        });
    }
    
    // Setup duty cycle control (range 0..1) - only on dashboard page
    const dutyCycleSlider = document.getElementById('dutyCycle');
    if (dutyCycleSlider) {
        const dutyCycleValue = document.getElementById('dutyCycleValue');

        dutyCycleSlider.addEventListener('change', async function(e) {
            const value = parseFloat(e.target.value);
            setKnobRotation(value);
            await updateDutyCycle(value);
        });

        dutyCycleSlider.addEventListener('input', function(e) {
            const value = parseFloat(e.target.value);
            dutyCycleValue.textContent = value.toFixed(2);
            setKnobRotation(value);
        });

        // Rotary knob interactions
        const knobDisplay = document.getElementById('knobDisplay');
        const knobPointer = document.getElementById('knobPointer');
        const MIN_ANGLE = -135; // degrees
        const MAX_ANGLE = 135;

        function valueToAngle(v) {
            return MIN_ANGLE + v * (MAX_ANGLE - MIN_ANGLE);
        }

        function angleToValue(a) {
            const clamped = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, a));
            return (clamped - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE);
        }

        function setKnobRotation(value) {
            const angle = valueToAngle(value);
            knobPointer.style.transform = `translateX(-50%) rotate(${angle}deg)`;
            dutyCycleValue.textContent = value.toFixed(2);
        }

        // initialize pointer
        setKnobRotation(parseFloat(dutyCycleSlider.value));

        let dragging = false;

        function getAngleFromEvent(e) {
            const rect = knobDisplay.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            // angle relative to top (0 = top), positive to the left
            const angle = Math.atan2(cx - clientX, cy - clientY) * 180 / Math.PI;
            return angle;
        }

        function startDrag(e) {
            e.preventDefault();
            dragging = true;
            onDrag(e);
        }

        function onDrag(e) {
            if (!dragging) return;
            const angle = getAngleFromEvent(e);
            const value = angleToValue(angle);
            dutyCycleSlider.value = value;
            setKnobRotation(value);
        }

        async function endDrag(e) {
            if (!dragging) return;
            dragging = false;
            const angle = getAngleFromEvent(e);
            const value = angleToValue(angle);
            dutyCycleSlider.value = value;
            setKnobRotation(value);
            await updateDutyCycle(parseFloat(value));
        }

        knobDisplay.addEventListener('mousedown', startDrag);
        window.addEventListener('mousemove', onDrag);
        window.addEventListener('mouseup', endDrag);
        // touch
        knobDisplay.addEventListener('touchstart', startDrag);
        window.addEventListener('touchmove', onDrag, { passive: false });
        window.addEventListener('touchend', endDrag);
    }
    
    // Check which page we're on
    const isDashboard = document.getElementById('dutyCycle') !== null;
    const isHistory = document.getElementById('dataTableBody') !== null;
    
    if (isDashboard) {
        // Initialize charts and real-time updates for dashboard
        initializeCharts();
        
        // Load initial data
        await loadPlantData();
        
        // Setup real-time data updates
        setInterval(async function() {
            await simulateAndLoadData();
            updateCharts();
            updateDataTable();
        }, 2000); // Update every 2 seconds
    } else if (isHistory) {
        // For history page, just load and display the table once
        await loadPlantData();
        updateDataTable();
    }
});

// Navigation function
function navigateToPage(page) {
    const pageMap = {
        'dashboard': 'dashboard.html',
        'history': 'history.html',
        'settings': 'settings.html'
    };
    
    if (pageMap[page]) {
        window.location.href = pageMap[page];
    }
}

function initializeCharts() {
    const chartConfig = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                display: false
            }
        },
        scales: {
            y: {
                grid: {
                    color: 'rgba(255, 255, 255, 0.05)',
                    drawBorder: false
                },
                ticks: {
                    color: 'rgba(255, 255, 255, 0.7)',
                    font: {
                        size: 11
                    }
                }
            },
            x: {
                grid: {
                    color: 'rgba(255, 255, 255, 0.05)',
                    drawBorder: false
                },
                ticks: {
                    color: 'rgba(255, 255, 255, 0.7)',
                    font: {
                        size: 11
                    },
                    maxRotation: 45,
                    minRotation: 0
                }
            }
        }
    };

    // Voltage Chart
    const voltageCanvas = document.getElementById('voltageChart');
    if (voltageCanvas) {
        const voltageCtx = voltageCanvas.getContext('2d');
        voltageChart = new Chart(voltageCtx, {
            type: 'line',
            data: {
                labels: timestampData,
                datasets: [{
                    label: 'Voltage (V)',
                    data: voltageData,
                    borderColor: '#f39c12',
                    backgroundColor: 'rgba(243, 156, 18, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#f39c12'
                }]
            },
            options: chartConfig
        });
    }

    // Current Chart
    const currentCanvas = document.getElementById('currentChart');
    if (currentCanvas) {
        const currentCtx = currentCanvas.getContext('2d');
        currentChart = new Chart(currentCtx, {
            type: 'line',
            data: {
                labels: timestampData,
                datasets: [{
                    label: 'Current (mA)',
                    data: currentData,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#e74c3c'
                }]
            },
            options: chartConfig
        });
    }

    // Moisture Chart
    const moistureCanvas = document.getElementById('moistureChart');
    if (moistureCanvas) {
        const moistureCtx = moistureCanvas.getContext('2d');
        moistureChart = new Chart(moistureCtx, {
            type: 'line',
            data: {
                labels: timestampData,
                datasets: [{
                    label: 'Moisture (%)',
                    data: moistureData,
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#3498db'
                }]
            },
            options: chartConfig
        });
    }

    // Power Chart
    const powerCanvas = document.getElementById('powerChart');
    if (powerCanvas) {
        const powerCtx = powerCanvas.getContext('2d');
        powerChart = new Chart(powerCtx, {
            type: 'line',
            data: {
                labels: timestampData,
                datasets: [{
                    label: 'Power (mW)',
                    data: powerData,
                    borderColor: '#2ecc71',
                    backgroundColor: 'rgba(46, 204, 113, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#2ecc71'
                }]
            },
            options: chartConfig
        });
    }
}

async function loadPlantData() {
    try {
        const response = await fetch('/api/plant-data');
        const data = await response.json();
        updateUIWithData(data);
    } catch (error) {
        console.error('Error loading plant data:', error);
    }
}

async function simulateAndLoadData() {
    try {
        const response = await fetch('/api/simulate-data', { method: 'POST' });
        const data = await response.json();
        if (data.success) {
            updateUIWithData(data.data);
        }
    } catch (error) {
        console.error('Error simulating data:', error);
    }
}

function updateUIWithData(data) {
    // Update metric cards
    document.getElementById('moistureValue').textContent = data.moisture.toFixed(1);
    document.getElementById('moistureBar').style.width = (data.moisture) + '%';
    
    // enforce output current and converter current to FIXED_CURRENT_A and clamp voltage <= 50V
    data.output_current = FIXED_CURRENT_A;
    data.converter_current = FIXED_CURRENT_A;
    data.output_voltage = Math.min(data.output_voltage, 50);

    document.getElementById('voltageValue').textContent = data.output_voltage.toFixed(2);
    document.getElementById('currentValue').textContent = (data.output_current * 1000).toFixed(1);
    
    const power = data.output_voltage * data.output_current * 1000;
    document.getElementById('powerValue').textContent = power.toFixed(1);
    
    // Update converter data
    document.getElementById('converterVoltage').textContent = data.converter_voltage.toFixed(2) + 'V';
    document.getElementById('converterCurrent').textContent = (data.converter_current * 1000).toFixed(1) + 'mA';
    
    // Update converter status
    const voltageStatus = data.converter_voltage <= 50 ? 'Stable' : 'Warning';
    document.getElementById('converterVoltageStatus').textContent = voltageStatus;
    document.getElementById('converterVoltageStatus').style.color = 
        voltageStatus === 'Stable' ? '#27ae60' : '#f39c12';
    
    // Add to chart data
    const timestamp = new Date().toLocaleTimeString();
    
    if (timestampData.length >= MAX_DATA_POINTS) {
        timestampData.shift();
        voltageData.shift();
        currentData.shift();
        moistureData.shift();
        powerData.shift();
    }
    
    timestampData.push(timestamp);
    voltageData.push(data.output_voltage);
    currentData.push(data.output_current * 1000);
    moistureData.push(data.moisture);
    powerData.push(power);
    
    // Save data to session storage for persistence across page navigation
    saveChartData();
}

function updateCharts() {
    if (voltageChart) {
        voltageChart.data.labels = timestampData;
        voltageChart.data.datasets[0].data = voltageData;
        voltageChart.update('none');
    }
    
    if (currentChart) {
        currentChart.data.labels = timestampData;
        currentChart.data.datasets[0].data = currentData;
        currentChart.update('none');
    }
    
    if (moistureChart) {
        moistureChart.data.labels = timestampData;
        moistureChart.data.datasets[0].data = moistureData;
        moistureChart.update('none');
    }
    
    if (powerChart) {
        powerChart.data.labels = timestampData;
        powerChart.data.datasets[0].data = powerData;
        powerChart.update('none');
    }
}

async function updateDutyCycle(value) {
    try {
        const response = await fetch('/api/duty-cycle', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ value })
        });
        
        const data = await response.json();
        if (data.success) {
            console.log('Duty cycle updated to:', value);
        }
    } catch (error) {
        console.error('Error updating duty cycle:', error);
    }
}

function updateDataTable() {
    const tableBody = document.getElementById('dataTableBody');
    
    // Get last 10 records
    const latestRecords = [];
    for (let i = Math.max(0, timestampData.length - 10); i < timestampData.length; i++) {
        latestRecords.push({
            timestamp: timestampData[i],
            moisture: moistureData[i],
            voltage: voltageData[i],
            current: currentData[i],
            power: (voltageData[i] * currentData[i] / 1000),
            converterVoltage: Math.min(voltageData[i], 50),
            converterCurrent: (FIXED_CURRENT_A * 1000).toFixed(1)
        });
    }
    
    if (latestRecords.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center">No data yet...</td></tr>';
        return;
    }
    
    tableBody.innerHTML = latestRecords.map(record => `
        <tr>
            <td>${record.timestamp}</td>
            <td>${record.moisture.toFixed(1)}</td>
            <td>${record.voltage.toFixed(3)}</td>
            <td>${record.current.toFixed(1)}</td>
            <td>${record.power.toFixed(2)}</td>
            <td>${record.converterVoltage.toFixed(2)}</td>
            <td>${record.converterCurrent}</td>
        </tr>
    `).reverse().join('');
}
