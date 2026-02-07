#!/bin/bash
set -e

# ============================================
# SwiftBill - One-Click Setup Script
# ============================================

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${BLUE}╔══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║         SwiftBill Setup Wizard           ║${NC}"
echo -e "${BLUE}║    Invoice Management for Freelancers    ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════╝${NC}"
echo ""

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed.${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Error: Node.js 18+ required. You have $(node -v)${NC}"
    echo "Please update Node.js from https://nodejs.org"
    exit 1
fi

echo -e "${GREEN}[OK]${NC} Node.js $(node -v) detected"

# Create .env file
if [ ! -f .env ]; then
    echo ""
    echo -e "${YELLOW}Let's configure your environment...${NC}"
    echo ""

    # Generate NextAuth secret
    NEXTAUTH_SECRET=$(openssl rand -base64 32 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")

    echo -e "${BLUE}Step 1/3: Stripe Setup${NC}"
    echo "  You need a Stripe account to accept payments."
    echo "  1. Go to https://dashboard.stripe.com/register (free)"
    echo "  2. Get API keys from https://dashboard.stripe.com/apikeys"
    echo ""

    read -p "  Enter your Stripe Secret Key (sk_test_... or sk_live_...): " STRIPE_SECRET_KEY
    read -p "  Enter your Stripe Publishable Key (pk_test_... or pk_live_...): " STRIPE_PUBLISHABLE_KEY

    echo ""
    echo -e "${BLUE}Step 2/3: Stripe Products${NC}"
    echo "  Create two subscription products in Stripe:"
    echo "  1. Go to https://dashboard.stripe.com/products"
    echo "  2. Click 'Add product'"
    echo "  3. Create 'SwiftBill Pro' at \$12/month (recurring)"
    echo "  4. Create 'SwiftBill Business' at \$29/month (recurring)"
    echo "  5. Copy the Price IDs (price_...) from each product"
    echo ""

    read -p "  Enter Pro plan Price ID (price_...): " STRIPE_PRO_PRICE_ID
    read -p "  Enter Business plan Price ID (price_...): " STRIPE_BUSINESS_PRICE_ID

    echo ""
    echo -e "${BLUE}Step 3/3: App URL${NC}"
    read -p "  Enter your app URL (press Enter for http://localhost:3000): " APP_URL
    APP_URL=${APP_URL:-http://localhost:3000}

    cat > .env << EOF
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="${NEXTAUTH_SECRET}"
NEXTAUTH_URL="${APP_URL}"
STRIPE_SECRET_KEY="${STRIPE_SECRET_KEY}"
STRIPE_PUBLISHABLE_KEY="${STRIPE_PUBLISHABLE_KEY}"
STRIPE_WEBHOOK_SECRET="whsec_placeholder"
STRIPE_PRO_PRICE_ID="${STRIPE_PRO_PRICE_ID}"
STRIPE_BUSINESS_PRICE_ID="${STRIPE_BUSINESS_PRICE_ID}"
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID="${STRIPE_PRO_PRICE_ID}"
NEXT_PUBLIC_STRIPE_BUSINESS_PRICE_ID="${STRIPE_BUSINESS_PRICE_ID}"
EOF

    echo ""
    echo -e "${GREEN}[OK]${NC} Environment configured"
else
    echo -e "${GREEN}[OK]${NC} .env file found"
fi

# Install dependencies
echo ""
echo -e "${BLUE}Installing dependencies...${NC}"
npm install

# Setup database
echo ""
echo -e "${BLUE}Setting up database...${NC}"
npx prisma db push

# Build the application
echo ""
echo -e "${BLUE}Building application...${NC}"
npm run build

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║          Setup Complete!                  ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  Start your app with: ${BLUE}npm start${NC}"
echo -e "  Or development mode: ${BLUE}npm run dev${NC}"
echo ""
echo -e "  Your app will be available at: ${BLUE}${APP_URL:-http://localhost:3000}${NC}"
echo ""
echo -e "${YELLOW}Next steps to start earning:${NC}"
echo "  1. Start the app and create your account"
echo "  2. Set up Stripe webhook (see README)"
echo "  3. Deploy to Vercel for free (see README)"
echo "  4. Share your landing page and start getting customers!"
echo ""
