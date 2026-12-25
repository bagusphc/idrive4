#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# One-time setup: clone the myNBT Apps Manager (does the real work) next to this folder and install ssh2.
# Needs Node.js (>=18) and git. Nothing from myNBT is redistributed in this repo.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js not found. Install Node >=18 first (e.g. 'brew install node' or https://nodejs.org)." >&2
  exit 1
fi

if [ ! -d "myNBT-iD4-Apps" ]; then
  echo "Cloning Kammelleon/myNBT-iD4-Apps (GPL-3.0; the real installer/unlock logic lives there)..."
  git clone --depth 1 https://github.com/Kammelleon/myNBT-iD4-Apps.git
fi

echo "Installing ssh2 in the myNBT repo (its only runtime dep for SSH)..."
( cd myNBT-iD4-Apps && npm install ssh2@^1.17.0 --omit=optional --no-audit --no-fund )

# make our own ssh2 resolvable too
npm install --no-audit --no-fund >/dev/null 2>&1 || npm install ssh2@^1.17.0 --omit=optional --no-audit --no-fund

echo "Setup done. The myNBT modules are at ./myNBT-iD4-Apps (override with MYNBT_REPO)."
echo "Next: plug in the ENET adapter + cable (ignition on), then: npm run state"
