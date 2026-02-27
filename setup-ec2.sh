#!/bin/bash
# NeuroNav — EC2 Free Tier Setup & Build Script
# Run once on a fresh t2.micro / t3.micro (1 GB RAM) instance.
# Usage: chmod +x setup-ec2.sh && ./setup-ec2.sh

set -e

echo "=== [1/6] Adding 2 GB swap (needed if RAM < 2 GB) ==="
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
  echo "Swap created."
else
  echo "Swap already exists — skipping."
fi

echo "=== [2/6] Installing Node.js 20 LTS (if not present) ==="
if ! command -v node &> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node -v && npm -v

echo "=== [3/6] Installing server dependencies ==="
cd server && npm install --omit=dev
cd ..

echo "=== [4/6] Installing client dependencies ==="
cd client && npm install
cd ..

echo "=== [5/6] Building client (Vite — low memory) ==="
cd client
# Limit Node heap to 512 MB — Vite needs far less than CRA/webpack
NODE_OPTIONS="--max-old-space-size=512" npm run build
cd ..

echo "=== [6/6] Done! ==="
echo ""
echo "Start the server with:  cd server && node index.js"
echo "Or use PM2:             pm2 start server/index.js --name neuronav"
