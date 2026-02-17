#!/bin/bash
# Quick Start Script for Custom Analytics

echo "📊 Custom Web Analytics - Quick Start"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js found: $(node --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✓ Dependencies installed"
echo ""

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️  Creating .env from .env.example..."
    cp .env.example .env
    echo "✓ .env created"
    echo "   Edit .env to configure allowed domains"
else
    echo "✓ .env already exists"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the server, run:"
echo "  npm start         (production)"
echo "  npm run dev       (development with auto-reload)"
echo ""
echo "Once started:"
echo "  📊 Visit: http://localhost:3000/example.html"
echo "  🚀 API:  http://localhost:3000/health"
echo "  📁 Logs: server/logs/events.json"
echo ""
