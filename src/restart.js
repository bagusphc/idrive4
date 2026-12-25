#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Restart the head unit (UDS hard reset via nbt_reset / gateway), the way the phone installer does.
// SSH (and the temporary debug SSH) will drop. Usage: node src/restart.js   (env: SSH_PORT, LOCAL, SSH_PASS)
const { ssh, restartMod, cfg, autoLocal, log } = require('./common');

(async () => {
  const local = autoLocal();
  const session = await ssh().connect({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, localAddress: local }, log, () => {});
  try {
    await restartMod().restartHeadUnit(session, local, log);
    console.log('Head unit is restarting.');
  } finally { try { session.close(); } catch {} }
})().catch(e => { console.error('ERROR:', e.message); process.exit(2); });
