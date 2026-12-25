#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Read-only: discover the head unit over ENET and report identity, VIN, debug state and port 22 state.
// Changes nothing. Usage: node src/ssh-state.js   (env: GATEWAY, LOCAL)
const { enet, cfg, autoLocal, log } = require('./common');

(async () => {
  const local = autoLocal();
  log('Gateway ' + cfg.gateway + (local ? ', local ' + local : ' (no ENET link-local found!)'));
  const st = await enet().sshState({ gatewayIp: cfg.gateway, localAddress: local, log });
  console.log(JSON.stringify(st, null, 2));
})().catch(e => { console.error('ERROR:', e.message); process.exit(2); });
