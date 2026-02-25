# Plant Microbial Fuel Cell Dashboard

A beautiful, real-time monitoring dashboard for plant integrated microbial fuel cell systems.

## Features

✨ **Modern UI**
- Beautiful gradient-based dark theme
- Responsive design for all devices
- Smooth animations and transitions

📊 **Real-time Monitoring**
- Live sensor data from ESP32
- Moisture level tracking
- Output voltage and current monitoring
- Power output calculations

🎚️ **Control Systems**
- Adjustable duty cycle knob (0-1)
- Auto-optimize function
- DC-DC converter monitoring

📈 **Data Visualization**
- Interactive charts using Chart.js
- Real-time data graphs
- Historical data table
- 1000+ data point storage

🔐 **Authentication**
- Secure login system
- Plant ID verification
- Session management

## Project Structure

```
├── package.json              # Project dependencies
├── server.js                 # Express backend server
├── public/
│   ├── index.html            # Login page
│   ├── dashboard.html        # Main dashboard
│   ├── css/
│   │   └── style.css         # All styling
│   └── js/
│       ├── app.js            # Login functionality
│       └── dashboard.js      # Dashboard functionality
└── data/
    ├── users.json            # User credentials
    └── plant_data.json       # Sensor data storage
```

## Installation

1. **Install Node.js** (if not already installed)
   - Download from [nodejs.org](https://nodejs.org/)

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Start the Server**
   ```bash
   npm start
   ```

4. **Open in Browser**
   - Navigate to `http://localhost:3000`
   - Use demo credentials:
     - ID: `plant001`
     - Password: `password123`

## API Endpoints

### Authentication
- `POST /api/login` - User login

### Plant Data
- `GET /api/plant-data` - Get current sensor readings
- `GET /api/plant-history` - Get historical data
- `POST /api/update-readings` - Update sensor data (from ESP32)
- `POST /api/simulate-data` - Simulate sensor data (testing)

### Control
- `POST /api/duty-cycle` - Set duty cycle (0-1)

## Dashboard Features

### Metrics Display
- **Moisture Level**: Percentage with visual bar
- **Output Voltage**: Current plant output voltage
- **Output Current**: Current plant output in mA
- **Power Output**: Calculated power in mW

### Control Panel
- **Duty Cycle Knob**: Visual control from 0-100%
- **Auto Optimize**: Automated optimization feature
- **Real-time Updates**: Data refreshes every 2 seconds

### Charts
- Voltage trend over time
- Current trend over time
- Moisture trend over time
- Power output trend over time

### Data Table
- Last 10 sensor readings
- Timestamp, values, and converter data
- Real-time updates

## Connecting ESP32

To connect your ESP32 sensor, send data to:

```
POST http://your-server:3000/api/update-readings
Content-Type: application/json

{
    "moisture": 65.5,
    "output_voltage": 0.42,
    "output_current": 0.15,
    "converter_voltage": 5.0,
    "converter_current": 0.1
}
```

## Customization

### Modify Users
Edit `data/users.json` to add more plants:

```json
{
    "users": [
        { "id": "plant001", "password": "password123" },
        { "id": "plant002", "password": "admin123" }
    ]
}
```

### Change Colors
Edit `:root` variables in `public/css/style.css`:

```css
:root {
    --primary-color: #2ecc71;
    --secondary-color: #3498db;
    /* ... */
}
```

### Update Data Points
Modify `MAX_DATA_POINTS` in `public/js/dashboard.js` to change chart history length.

## Browser Compatibility

- Chrome/Chromium (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (responsive design)

## Performance

- Lightweight (~100KB total assets)
- Real-time updates every 2 seconds
- Chart.js for efficient visualization
- Automatic data cleanup (keeps last 1000 records)

## Future Enhancements

- Database integration (MongoDB, PostgreSQL)
- WebSocket for real-time updates
- Email alerts for anomalies
- Data export (CSV, PDF)
- Multi-plant management
- Admin dashboard
- Data analytics

## License

MIT

## Support

For issues or questions, please check the server console for error messages.
