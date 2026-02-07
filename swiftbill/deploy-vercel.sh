#!/bin/bash
set -e

# ============================================
# SwiftBill - Deploy to Vercel (Free Hosting)
# ============================================

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${BLUE}╔══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║    SwiftBill - Deploy to Vercel          ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════╝${NC}"
echo ""

# Check for Vercel CLI
if ! command -v vercel &> /dev/null; then
    echo -e "${YELLOW}Installing Vercel CLI...${NC}"
    npm install -g vercel
fi

echo -e "${GREEN}[OK]${NC} Vercel CLI available"
echo ""
echo -e "${YELLOW}Before deploying, make sure you have:${NC}"
echo "  1. A Vercel account (https://vercel.com - free)"
echo "  2. Your Stripe keys ready"
echo "  3. Updated your .env file"
echo ""
echo -e "${BLUE}Deploying to Vercel...${NC}"
echo ""
echo "Note: Vercel will ask you some questions."
echo "For the database, you'll need to switch from SQLite to"
echo "a hosted database (Vercel Postgres or PlanetScale)."
echo ""
echo "For a simpler option, use Railway (https://railway.app)"
echo "which supports SQLite and has a free tier."
echo ""

read -p "Continue with Vercel deployment? (y/n): " CONFIRM
if [ "$CONFIRM" != "y" ]; then
    echo "Deployment canceled."
    exit 0
fi

vercel --prod

echo ""
echo -e "${GREEN}Deployment complete!${NC}"
echo ""
echo -e "${YELLOW}Post-deployment steps:${NC}"
echo "  1. Set environment variables in Vercel dashboard:"
echo "     vercel env add NEXTAUTH_SECRET"
echo "     vercel env add STRIPE_SECRET_KEY"
echo "     (add all vars from .env)"
echo ""
echo "  2. Update NEXTAUTH_URL to your Vercel domain"
echo ""
echo "  3. Set up Stripe webhook pointing to:"
echo "     https://your-app.vercel.app/api/stripe/webhook"
echo ""
