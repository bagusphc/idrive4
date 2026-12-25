// SPDX-License-Identifier: GPL-3.0-only
// Shared helpers. This project is a thin wrapper around the open-source myNBT Apps Manager
// (https://github.com/Kammelleon/myNBT-iD4-Apps), whose modules do the real work. Run setup.sh
// first to clone it next to this folder and install ssh2. Nothing from that project is copied here.
const path = require('node:path');

const MYNBT = process.env.MYNBT_REPO || path.resolve(__dirname, '..', 'myNBT-iD4-Apps');

function need(rel) {
  try { return require(path.join(MYNBT, rel)); }
  catch (e) {
    throw new Error('Cannot load ' + rel + ' from myNBT repo at ' + MYNBT +
      '. Run ./setup.sh first (clones myNBT-iD4-Apps and installs ssh2), or set MYNBT_REPO. (' + e.message + ')');
  }
}

const enet        = () => need('manager/src/nbt/enet/index.js');
const ssh         = () => need('manager/src/nbt/ssh.js');
const phone       = () => need('manager/src/nbt/phone/descriptor.js');
const restartMod  = () => need('manager/src/nbt/restart.js');

const cfg = {
  // ENET diagnostic gateway endpoint (ECU routing). On a direct HU wiring this is the HU diag IP.
  gateway:  process.env.GATEWAY  || '169.254.49.33',
  // Head-unit IP where SSH listens (read automatically during unlock; this is the usual value).
  host:     process.env.HU_IP    || '169.254.199.99',
  // Local link-local IPv4 of your ENET adapter (auto-detected if omitted).
  local:    process.env.LOCAL    || undefined,
  port:     Number(process.env.SSH_PORT || 22),  // 22 = temporary debug SSH; 31 = permanent srm patch
  user:     process.env.SSH_USER || 'root',
  // NBT factory root password; public default from mmsa-tech/nbt-tool. Override with SSH_PASS.
  password: process.env.SSH_PASS || 'ts&SK412',
  stateDir: process.env.STATE_DIR || path.resolve(__dirname, '..', 'ssh-state'),
};

// auto-detect the ENET adapter's link-local IPv4 if LOCAL not given (macOS/Linux)
function autoLocal() {
  if (cfg.local) return cfg.local;
  const os = require('node:os');
  for (const list of Object.values(os.networkInterfaces())) {
    for (const e of list || []) {
      if (e.family === 'IPv4' && !e.internal && e.address.startsWith('169.254.')) return e.address;
    }
  }
  return undefined;
}

const log = l => console.log('[nbt]', l);

module.exports = { MYNBT, enet, ssh, phone, restartMod, cfg, autoLocal, log };
