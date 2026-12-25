#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Open the NBT's SSH service over ENET using the UDS Seed/Key sequence (the original-NBT key, via
// myNBT/mmsa-tech). This is temporary SSH on port 22 (debug mode) and clears on head-unit reboot.
// A record of the original state is saved under ssh-state/ so it can be closed cleanly later.
// Usage: node src/unlock-ssh.js   (env: GATEWAY, LOCAL, STATE_DIR)
const fs = require('node:fs');
const { enet, cfg, autoLocal, log } = require('./common');

(async () => {
  const local = autoLocal();
  if (!local) throw new Error('No ENET link-local (169.254.x.x) adapter found. Plug in the USB-LAN adapter and ENET cable, ignition on.');
  fs.mkdirSync(cfg.stateDir, { recursive: true });
  log('Opening SSH via ENET (gateway ' + cfg.gateway + ', local ' + local + ')...');
  const r = await enet().unlockSsh({ gatewayIp: cfg.gateway, localAddress: local, stateDir: cfg.stateDir, log });
  console.log('OPENED:', JSON.stringify(r, null, 2));
  console.log('\nSSH is up. Log in (legacy algorithms required for the old OpenSSH):');
  console.log("  ssh -o HostKeyAlgorithms=+ssh-rsa -o KexAlgorithms=+diffie-hellman-group1-sha1 \\");
  console.log("      -o Ciphers=+aes128-cbc -o MACs=+hmac-sha1 -o StrictHostKeyChecking=no \\");
  console.log("      -o UserKnownHostsFile=/dev/null " + cfg.user + '@' + (r.huIp || cfg.host));
  console.log('  password: the NBT factory password (public default: ts&SK412)');
})().catch(e => { console.error('ERROR:', e.message); process.exit(2); });
