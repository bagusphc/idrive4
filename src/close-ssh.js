#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Cleanly close the temporary debug SSH (port 22) that unlock-ssh.js opened, using the saved
// original-state record. Only acts on the exact vehicle recorded. (A head-unit reboot also closes it.)
// Usage: node src/close-ssh.js [stateFile]   (default: newest record in ssh-state/)
const fs = require('node:fs');
const path = require('node:path');
const { enet, cfg, autoLocal, log } = require('./common');

function newestRecord(dir) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
    .map(f => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  if (!files.length) throw new Error('No saved state record in ' + dir + '. Nothing to close from here.');
  return path.join(dir, files[0].f);
}

(async () => {
  const local = autoLocal();
  const statePath = process.argv[2] || newestRecord(cfg.stateDir);
  log('Closing SSH using record ' + statePath);
  const r = await enet().restoreSsh({ gatewayIp: cfg.gateway, localAddress: local, statePath, log });
  console.log('CLOSED:', JSON.stringify(r, null, 2));
})().catch(e => { console.error('ERROR:', e.message); process.exit(2); });
