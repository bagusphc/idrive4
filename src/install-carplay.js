#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Install Android Auto + CarPlay (valinet/nbt-aacp) onto the NBT over SSH, using the myNBT phone
// installer modules. Downloads the latest release *-python.zip from GitHub and verifies its SHA-256,
// or installs a local package passed with PKG=/path/to.zip. Installs into the spare slot (the running
// slot is left intact). Requires SSH already open (port 22 via unlock-ssh.js, or 31 if the srm patch is on).
// Usage: node src/install-carplay.js [--restart]    (env: SSH_PORT, LOCAL, SSH_PASS, PKG)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');
const { createHash } = require('node:crypto');
const { ssh, phone, restartMod, cfg, autoLocal, log } = require('./common');

const REPO = process.env.AACP_REPO || 'valinet/nbt-aacp';
const ASSET_SUFFIX = '-python.zip';

function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'nbt-carplay-macos', ...headers } }, res => {
      if ([301, 302, 307, 308].includes(res.statusCode)) { res.resume(); return resolve(get(res.headers.location, headers)); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode + ' for ' + url)); }
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

async function fetchLatest() {
  log('Fetching latest ' + REPO + ' release...');
  const rel = JSON.parse((await get('https://api.github.com/repos/' + REPO + '/releases/latest',
    { Accept: 'application/vnd.github+json' })).toString('utf8'));
  const asset = (rel.assets || []).find(a => a.name.endsWith(ASSET_SUFFIX));
  if (!asset) throw new Error('No *' + ASSET_SUFFIX + ' asset in release ' + rel.tag_name);
  log('Release ' + rel.tag_name + ' -> ' + asset.name + ' (' + asset.size + ' bytes)');
  const bytes = await get(asset.browser_download_url);
  const want = (asset.digest || '').replace(/^sha256:/, '');
  const got = createHash('sha256').update(bytes).digest('hex');
  if (want && want !== got) throw new Error('SHA-256 mismatch! expected ' + want + ' got ' + got);
  log('SHA-256 ' + (want ? 'verified ' + got : '(no published digest) ' + got));
  return bytes;
}

(async () => {
  const restart = process.argv.includes('--restart');
  const bytes = process.env.PKG ? fs.readFileSync(process.env.PKG) : await fetchLatest();
  const desc = phone();
  const pkg = desc.loadPackage(bytes);
  log('Package ' + pkg.providers + ', ' + pkg.files.length + ' files');

  const local = autoLocal();
  const session = await ssh().connect({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, localAddress: local }, log, () => {});
  try {
    const nbt = desc.remote(session);
    const before = await desc.status(nbt, log);
    if (before.installed) log('Note: a package is already installed; this installs into the spare slot.');
    const res = await desc.install(nbt, pkg.providers, pkg.files, log, () => {}, {});
    console.log('INSTALLED:', JSON.stringify(res, null, 2));
    if (restart) {
      log('Restarting head unit to activate (SSH will drop)...');
      await restartMod().restartHeadUnit(session, local, log);
      console.log('Head unit restarting. After boot: hold BACK on iDrive, plug phone via USB.');
    } else {
      console.log('\nDone. Restart the head unit (node src/restart.js) or hold the iDrive knob, then hold BACK.');
    }
  } finally { try { session.close(); } catch {} }
})().catch(e => { console.error('ERROR:', e.message); process.exit(2); });
