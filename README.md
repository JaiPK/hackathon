# Leak Detector - Financial Leak Detection App

A React Native app built with Expo that helps users detect financial leaks through SMS transaction analysis, AI-powered insights, and CSV import capabilities.

## Features

- 📱 **SMS Transaction Parsing** - Automatically extract transactions from bank SMS
- 💸 **Leak Detection** - Identify subscriptions, micro-leaks, and spending spikes
- 🤖 **AI Insights** - Get personalized financial recommendations
- 📊 **Advanced Analytics** - Daily averages, projections, category breakdowns
- 📤 **CSV Import/Export** - Upload bank statements and download transaction data
- 🎨 **Modern UI** - Professional gradient design with smooth animations

## Tech Stack

**Frontend:**
- React Native + Expo
- TypeScript
- Axios for API calls
- Expo LinearGradient, DocumentPicker, FileSystem, Sharing

**Backend:**
- FastAPI (Python)
- SQLAlchemy + SQLite
- OpenAI API for insights
- JWT authentication

## Prerequisites

- Node.js 18+ and npm
- Python 3.12+
- Expo CLI (`npm install -g expo-cli`)
- OpenAI API key (for AI insights)

## Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd leak-detector
```

### 2. Backend Setup

```bash
cd leak-detector-backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << EOF
OPENAI_API_KEY=your_openai_api_key_here
SECRET_KEY=your_jwt_secret_key_here
DATABASE_URL=sqlite:///./leak_detector.db
EOF

# Run the backend
python -m uvicorn main:app --reload --port 8000 --host 0.0.0.0
```

Backend will run at `http://localhost:8000`

### 3. Frontend Setup

```bash
cd leak-detector-app

# Install dependencies
npm install

# Update API URL
# Edit utils/apiClient.ts and change API_BASE_URL to your machine's IP
# For Expo Go: Use your LAN IP (e.g., 192.168.1.100:8000)
# For localhost: Use http://localhost:8000

# Start the app
npm start
```

### 4. Run the App

- **Expo Go (Physical Device)**: Scan QR code with Expo Go app
- **iOS Simulator**: Press `i` in terminal
- **Android Emulator**: Press `a` in terminal
- **Web**: Press `w` in terminal

## Configuration

### API Endpoint

Update the API URL in `leak-detector-app/utils/apiClient.ts`:

```typescript
// For physical device (Expo Go)
const API_BASE_URL = "http://<YOUR_LOCAL_IP>:8000";

// For simulator/emulator
const API_BASE_URL = "http://localhost:8000";
```

Find your local IP:
- **macOS/Linux**: `hostname -I` or `ifconfig | grep inet`
- **Windows**: `ipconfig` and look for IPv4 Address

### Environment Variables (Backend)

Create `.env` file in `leak-detector-backend/`:

```env
OPENAI_API_KEY=sk-...your-key-here
SECRET_KEY=your-random-secret-key-for-jwt
DATABASE_URL=sqlite:///./leak_detector.db
```

## Usage

### First Time Setup

1. **Register**: Create an account on the login screen
2. **Sync SMS**: Tap "Scan SMS & Sync" on dashboard (uses 25 demo transactions)
3. **View Leaks**: Navigate to "All Leaks" tab to see detected leaks
4. **Run Analysis**: Go to "AI Insights" and tap "Run Analysis"

### Import CSV

1. Go to **Settings** tab
2. Tap **Import CSV**
3. Select a CSV file with format:
   ```csv
   Date,Description,Amount,Category
   2026-01-14,Netflix,649,Entertainment
   2026-01-13,Swiggy,450,Food
   ```

### Export Data

1. Go to **Settings** tab
2. Tap **Export Data**
3. Share the generated CSV file

## Demo Data

The app includes 25 mock transactions:
- 3× Netflix (₹649 each)
- 3× Spotify (₹119 each)
- 3× Amazon Prime (₹299 each)
- 11× Micro-leaks (parking, chai, small shops)
- 5× Food delivery orders

**Total**: ₹5,578 with ~₹3,400 in detected leaks (61%)

## Project Structure

```
leak-detector/
├── leak-detector-app/          # React Native frontend
│   ├── app/                     # Screens (Expo Router)
│   │   ├── (tabs)/             # Tab navigation
│   │   ├── login.tsx
│   │   ├── onboarding.tsx
│   │   └── leaks.tsx
│   ├── components/             # Reusable components
│   ├── constants/              # Theme, colors
│   ├── utils/                  # API client, auth, SMS
│   └── package.json
│
└── leak-detector-backend/      # FastAPI backend
    ├── routers/                # API endpoints
    │   ├── auth_router.py
    │   ├── transactions.py
    │   ├── analytics.py
    │   ├── ai_insights.py
    │   └── csv_import.py
    ├── models.py               # SQLAlchemy models
    ├── database.py             # DB setup
    ├── main.py                 # FastAPI app
    └── requirements.txt
```

## Troubleshooting

### Backend Not Accessible

- Check backend is running: `curl http://localhost:8000/health`
- Verify firewall allows port 8000
- For physical device, use LAN IP not localhost

### Dashboard Loading Forever

- Ensure backend is running
- Check API URL in `apiClient.ts` matches your backend
- Logout and login again to refresh token

### CSV Import Not Working

- Check CSV format matches expected structure
- Ensure date format is supported (YYYY-MM-DD, DD-MM-YYYY, etc.)
- Verify backend is running and accessible

### 401 Authentication Error

- Logout and login again
- Clear app data and re-register
- Check backend JWT secret is set in `.env`

## Development

### Add New Feature

1. **Backend**: Add route in `routers/`
2. **Frontend**: Add API method in `utils/apiClient.ts`
3. **UI**: Create screen in `app/` or component in `components/`

### Run Tests

```bash
# Backend
cd leak-detector-backend
pytest

# Frontend (if tests configured)
cd leak-detector-app
npm test
```

## License

MIT License - See LICENSE file for details

## Contributors

Built with ❤️ by the Leak Detector Team

## Support

For issues and questions:
- Open an issue on GitHub
- Contact: support@leakdetector.app
# hackathon
