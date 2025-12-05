#!/bin/bash

echo "🚀 Setting up InsightWise for local development..."

# 1. Install dependencies
echo "📦 Installing dependencies..."
npm install

# 2. Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# 3. Setup database
echo "🗄️ Setting up SQLite database..."
mkdir -p db
npx prisma db push

# 4. Show database info
echo "📋 Database location: ./db/custom.db"
echo "🎯 To view database: npx prisma studio"

echo ""
echo "✅ Setup complete! Run 'npm run dev' to start the development server."
echo "🌐 Your app will be available at http://localhost:3000"