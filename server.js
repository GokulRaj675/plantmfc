const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Data file paths
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const PLANT_DATA_FILE = path.join(__dirname, 'data', 'plant_data.json');

// Initialize data directory and files
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}

// Initialize users file if it doesn't exist
if (!fs.existsSync(USERS_FILE)) {
  const defaultUsers = {
    users: [
      { id: 'plant001', password: 'password123' },
      { id: 'plant002', password: 'admin123' }
    ]
  };
  fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
}

// Initialize plant data file if it doesn't exist
if (!fs.existsSync(PLANT_DATA_FILE)) {
  const defaultData = {
    current_values: {
      moisture: 65,
      output_voltage: 0.42,
      output_current: 0.15,
      duty_cycle: 0.5,
      converter_voltage: 5.0,
      converter_current: 0.1
    },
    history: []
  };
  fs.writeFileSync(PLANT_DATA_FILE, JSON.stringify(defaultData, null, 2));
}

// Routes

// Login endpoint
app.post('/api/login', (req, res) => {
  const { plantId, password } = req.body;

  try {
    const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    const user = users.users.find(u => u.id === plantId && u.password === password);

    if (user) {
      res.json({ success: true, token: btoa(plantId), plantId: plantId });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get current plant data
app.get('/api/plant-data', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(PLANT_DATA_FILE, 'utf8'));
    res.json(data.current_values);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read data' });
  }
});

// Get plant data history
app.get('/api/plant-history', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(PLANT_DATA_FILE, 'utf8'));
    res.json(data.history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read history' });
  }
});

// Update duty cycle
app.post('/api/duty-cycle', (req, res) => {
  const { value } = req.body;

  if (value < 0 || value > 1) {
    return res.status(400).json({ error: 'Duty cycle must be between 0 and 1' });
  }

  try {
    const data = JSON.parse(fs.readFileSync(PLANT_DATA_FILE, 'utf8'));
    data.current_values.duty_cycle = value;
    fs.writeFileSync(PLANT_DATA_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true, duty_cycle: value });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update duty cycle' });
  }
});

// Update plant readings (from ESP32)
app.post('/api/update-readings', (req, res) => {
  const { moisture, output_voltage, output_current, converter_voltage, converter_current } = req.body;

  try {
    const data = JSON.parse(fs.readFileSync(PLANT_DATA_FILE, 'utf8'));
    
    // Update current values
    if (moisture !== undefined) data.current_values.moisture = moisture;
    if (output_voltage !== undefined) data.current_values.output_voltage = output_voltage;
    if (output_current !== undefined) data.current_values.output_current = output_current;
    if (converter_voltage !== undefined) data.current_values.converter_voltage = converter_voltage;
    if (converter_current !== undefined) data.current_values.converter_current = converter_current;

    // Add to history
    const timestamp = new Date().toISOString();
    data.history.push({
      timestamp,
      ...data.current_values
    });

    // Keep only last 1000 records
    if (data.history.length > 1000) {
      data.history = data.history.slice(-1000);
    }

    fs.writeFileSync(PLANT_DATA_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update readings' });
  }
});

// Simulate sensor data (for testing)
app.post('/api/simulate-data', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(PLANT_DATA_FILE, 'utf8'));
    
    // Generate realistic random data
    data.current_values.moisture = Math.max(20, Math.min(95, data.current_values.moisture + (Math.random() - 0.5) * 5));
    data.current_values.output_voltage = Math.max(0.1, Math.min(0.8, data.current_values.output_voltage + (Math.random() - 0.5) * 0.1));
    data.current_values.output_current = Math.max(0.05, Math.min(0.5, data.current_values.output_current + (Math.random() - 0.5) * 0.05));
    data.current_values.converter_voltage = 5.0 + (Math.random() - 0.5) * 0.2;
    data.current_values.converter_current = Math.max(0.05, Math.min(0.3, data.current_values.converter_current + (Math.random() - 0.5) * 0.03));

    // Add to history
    const timestamp = new Date().toISOString();
    data.history.push({
      timestamp,
      ...data.current_values
    });

    if (data.history.length > 1000) {
      data.history = data.history.slice(-1000);
    }

    fs.writeFileSync(PLANT_DATA_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true, data: data.current_values });
  } catch (error) {
    res.status(500).json({ error: 'Failed to simulate data' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Plant Microbial Fuel Cell Dashboard running on port ${PORT}`);
});
