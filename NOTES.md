# BMW NBT — SSH access notes

Vehicle: VIN `<YOUR-VIN>` — **original NBT** (iDrive 4, x86 QNX), BTLD `00001275`.
Head unit MAC `<HU-MAC>`.

## Addresses (ENET, link-local — can change after reboot)
- Mac USB-LAN adapter: ASIX **AX88179** (driver: ASIX_USB_Device_App, DEXT `com.asix.dext.usbdevice`), interface `en6`.
- NBT diagnostic endpoint: `169.254.49.33` (TCP 6801 UDS, 6811 ident). ECU addr `0x63`.
- NBT head-unit IP (SSH target): `169.254.199.99` (port 22 when debug on).

## What works: SSH via ENET seed/key (OPTION 4) — from the Mac, no Windows, free
- Tool: open-source **Kammelleon/myNBT-iD4-Apps** (`manager/src/nbt/enet/`), method credited to **mmsa-tech/nbt-tool**.
- Pure Node.js (node:net/dgram/crypto). Ran with standalone Node v22 (no install).
- Correct **NBT original** security key (RSA 1024, BTLD 00001275). bavarian-ssh-client FAILS here because it uses the **NBT EVO** key (NRC 0x35 invalidKey).
- UDS flow to ECU 0x63: `10 03` (ext session) → `31 01 FD 2E` challenge → md5+modpow key → `31 01 FD 2F`+key → `31 01 FD AC` (open). Close: `31 01 A0 B0`. Debug state read: `31 03 A0 B0`.
- Opens SSH on **port 22** (OpenSSH 5.2 QNX). **Temporary** — cleared on head-unit reboot/sleep.
- Discovery (UDP broadcast 6811 for DIAGADR 10) does NOT answer on this car — must pass `gatewayIp: 169.254.49.33` directly to bypass discovery.
- Preconditions enforced by tool: debug == 0x00 AND port 22 refused AND BTLD 00001275. All met.
- Original-state record saved under `nbt-ssh-state/` → can cleanly close with `restoreSsh`, or just reboot car.

### Login (user does this; empty password)
```
ssh -o HostKeyAlgorithms=+ssh-rsa -o KexAlgorithms=+diffie-hellman-group1-sha1 -o Ciphers=+aes128-cbc -o MACs=+hmac-sha1 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null root@169.254.199.99
```
user `root`. Password = NBT factory password **`ts&SK412`** (from nbt-tool `app/mediabt_fix.py` `DEFAULT_PASSWORD`). Empty password is rejected. SSH client legacy algos above are required (OpenSSH 5.2 era); host-key RSA accepted fine.

## Post-reboot status (confirmed working)
- After `nbt_reset` reboot: debug SSH (port 22) closed as expected; **port 31 (USB srm patch) came UP** — `/var/opt/sys/{srm.cfg,libsrm.so}` present and active, so permanent root SSH on port 31 now works (`root` / `ts&SK412`).
- CarPlay/AA plugin confirmed: status `installed, running slot A, version 2026.12.25.154-0d6c4616+CLEAN`. Plugin loads each boot. Open on iDrive with hold-BACK; iPhone USB → CarPlay.
- Net result: BOTH permanent — CarPlay/Android Auto AND port-31 root SSH.

## USB .bin HU Tool patch (PERMANENT) — did activate after full reboot
- File `UPD12345.BIN` = genuine HU Tool 2.6 NBT-SSH patch (tar: `srm.cfg` symlink-traversal + `libsrm.so` x86 QNX that runs `pfctl -d` + `sshd -p 31` each boot). Opens SSH on **port 31**, survives reboot.
- iDrive shows "operation currently not available"/"update not possible" = NORMAL for this method.
- Needs head unit to fully sleep/restart with stick inserted to load. In testing port 31 stayed refused — patch did not load.
- To close port-31 patch later: `mv /var/opt/sys/srm.cfg /var/opt/sys/srm.cfg.off`.
- Side effect: `pfctl -d` every ~15s breaks My BMW / remote services / auto clock.

## CarPlay + Android Auto install (DONE — permanent)
- App = valinet/nbt-aacp (single package = both AA + CarPlay). Installed via myNBT phone installer modules run headless from Mac (Node + ssh2).
- Build installed: **2026.12.25.154-0d6c4616** (asset `*-python.zip`, sha256 `f8a397a5ad32abea1086c9c0bcce84035cc0093f1bfc6d5bfe4f18593c0bb464`).
- Installed into **slot A** (2-slot system). 44 files → `/var/opt/hmi/data/rw/NbtAndroidAutoRT/slot-a/` + loader `/var/opt/hmi/data/rw/Plugins/NbtAndroidAuto/{libNbtAndroidAuto.so,NbtAndroidAuto.manifest}`.
- Loads via HMI plugin every boot → **PERMANENT**, independent of debug SSH. Activated by `nbt_reset` (hard reset 11 01).
- Use: after boot, **hold BACK** on iDrive to open; plug iPhone USB → CarPlay, Android phone → Android Auto.
- Uninstall: myNBT `uninstall` (phone/uninstall.js), or remove slot + Plugins/NbtAndroidAuto.
- Headless runner approach: `require(repo/manager/src/nbt/ssh.js).connect({host:'169.254.199.99',user:'root',password:'ts&SK412',localAddress:en6-ip})` → `require(repo/manager/src/nbt/phone/descriptor.js)` → `.remote(session)`, `.loadPackage(zipBytes)`, `.install(nbt, version, files, log)`, `.status(nbt)`. Needs `npm install ssh2` in repo root. Preflight/compat all passed (QNX x86pc 6.5.0).

## Wired CarPlay: WORKING (confirmed by user, 2026-12-25). Wireless: needs extra HW
Wireless CarPlay/AA on NBT needs radio hardware (unit has none usable). Two routes:

### Route A (simple): supported USB Wi-Fi stick — only these 4 USB IDs accepted (nbt_wifi.c WUSB_IDS)
- 2357:011e TP-Link Archer T2U Nano AC600 (RTL8821AU, 20MHz) — CarPlay F30
- 2357:012d **TP-Link Archer T3U AC1300 (RTL8812BU)** — CarPlay F10 — RECOMMENDED
- 2357:012e TP-Link Archer T3U Nano (RTL8812BU) — CarPlay F15
- 2c4e:010a Mercusys MA30N AC1300 Nano (RTL8812BU) — Android Auto F11
- Plug into NBT USB; build ≥2026.12.22 auto-starts wireless, no coding. iPhone pairs to CAR Bluetooth (iAP2 over BT), receives Wi-Fi SSID/pass over BT, auto-joins AP (5GHz ch36 WPA2). Keeps cellular for internet.
- Optional `/var/opt/hmi/data/rw/NbtAndroidAutoRT/wifi.conf` (copy from wifi.conf.default): ssid (default "BMW "+last5 VIN), passphrase (random in wifi.psk), country DE, channel 36.
- Turn off: Settings > Connections > Wireless, untick phone. Priority: cable > board > stick.

### Route B: Radxa ZERO 3W bridge board on NBT USB (self-contained BT+WiFi; stock radxa bookworm image; run radxa/nbt-setup.sh). iPhone pairs to BOARD Bluetooth. More setup; only if stick route fails.

## Runner / tooling locations (scratchpad — may be cleared on reboot)
- repo clone + Node + runner scripts were under the session scratchpad; re-clone repo and re-download Node if gone.
