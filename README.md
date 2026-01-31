<<<<<<< HEAD
# vibe_code
vibe coded software or application
=======
# SaaS Analytics Dashboard

A modern, AI-powered analytics platform built with React and FastAPI, featuring real-time data synchronization and local AI analysis.

## Features

### 📊 Core Analytics
- **Instant Dashboards** - Auto-detected KPIs and visualizations from CSV/Excel files
- **Smart Charts** - Adaptive visualizations based on data types
- **Data Health Monitoring** - Quality checks and completeness scoring

### 🤖 AI-Powered Insights
- **Alex (AI Partner)** - Natural language chat interface for data queries
- **CEO Mode** - Automated executive summaries with insights, actions, and business narratives
- **Local AI** - 100% private, runs on Ollama (Llama 3.2 1B)

### 🔄 Real-Time Features
- **Live Data Bridge** - Monitor local files for changes with instant dashboard updates
- **WebSocket Sync** - Real-time data streaming from file system to frontend
- **State Persistence** - Remembers your session across page refreshes

### 📈 Business Tools
- **Strategy Simulator** - What-if analysis for pricing and churn scenarios
- **Industry Benchmarking** - Compare metrics against industry standards
- **Intelligent Alerts** - Automated anomaly detection and warnings
- **PDF Reports** - One-click export of insights and visualizations

## Tech Stack

### Frontend
- **React** (Vite) - Fast, modern UI framework
- **Tailwind CSS** - Utility-first styling
- **Recharts** - Data visualization library
- **Axios** - HTTP client
- **WebSocket** - Real-time communication

### Backend
- **FastAPI** - High-performance Python web framework
- **Pandas** - Data processing and analysis
- **Ollama** - Local AI inference
- **Watchdog** - File system monitoring
- **WebSocket** - Real-time data push

## Installation

### Prerequisites
- Python 3.8+
- Node.js 16+
- Ollama (for AI features)

### Backend Setup
```bash
cd backend
pip install -r requirements.txt

# Configure environment (optional)
echo "OLLAMA_MODEL=llama3.2:1b" > .env

# Start server
python -m uvicorn backend.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Ollama Setup
```bash
# Install Ollama from https://ollama.ai
# Pull the model
ollama pull llama3.2:1b

# Start Ollama service
ollama serve
```

## Usage

1. **Upload Mode**: Drag and drop your CSV/Excel file
2. **Live Bridge Mode**: Connect to a local file for real-time updates
3. **Chat with Alex**: Ask questions about your data in natural language
4. **CEO Mode**: Get automated executive summaries
5. **Strategy Simulator**: Test different business scenarios

## Project Structure

```
vibe_code/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── ai_engine.py         # Ollama AI integration
│   ├── data_parser.py       # Data processing logic
│   ├── file_watcher.py      # File monitoring service
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── App.jsx          # Main application
│   │   └── index.css        # Global styles
│   └── package.json         # Node dependencies
└── test_data.csv            # Sample data file
```

## Key Features Explained

### State Persistence
The application uses `localStorage` to preserve:
- Uploaded data
- Active tab selection
- Mode preference (Upload vs Live Bridge)
- Connection state

### CEO Mode
Generates structured business insights:
- **Insights**: Data-driven observations
- **Actions**: Concrete recommendations
- **Story**: Business narrative summary

### Live Bridge
Real-time file monitoring workflow:
1. User provides local file path
2. Backend starts `watchdog` file monitor
3. On file save, data is re-parsed
4. Updates pushed via WebSocket
5. Frontend re-renders dashboard instantly

## Performance Optimizations

- **Lightweight AI Model**: Llama 3.2 1B for fast inference on laptops
- **Optimized Prompts**: Reduced token count for faster responses
- **Async Endpoints**: Non-blocking I/O for better concurrency
- **Data Sampling**: Shows top 10 rows to AI for speed
- **localStorage Caching**: Instant page loads

## Contributing

This is a personal project, but suggestions and feedback are welcome!

## License

MIT

## Author

Built by Peeyush
>>>>>>> 83573ea (docs: Add comprehensive README)
