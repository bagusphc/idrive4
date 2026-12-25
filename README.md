# nbt-carplay-macos

Open **root SSH** and install **Android Auto + Apple CarPlay** on an **original BMW NBT (iDrive 4, QNX 6.5 x86)** head unit, driven from **macOS or Linux** over a direct **ENET** cable — no Windows, no paid FeatureInstaller code.

This is a thin command-line wrapper around the open-source **[myNBT Apps Manager](https://github.com/Kammelleon/myNBT-iD4-Apps)** (which is normally a Windows/Electron GUI). All the real work — the ENET UDS Seed/Key SSH unlock and the phone-package installer — lives in that project and in the projects it builds on. **This repo copies none of their code**; `setup.sh` clones myNBT locally and these scripts call its modules.

> ⚠️ **Experimental, at your own risk.** This modifies your head unit. It can, in the worst case, leave it inoperable. Only for the **original NBT (BTLD 00001275), not NBT EVO**. Use only on a car you own.

## What it does

- **Unlock SSH over ENET** — sends the UDS Seed/Key sequence with the correct *original-NBT* key to enable the debug SSH service on **port 22**. This is **temporary** (clears on head-unit reboot). This is the step the EVO-keyed tools (e.g. bavarian-ssh-client) fail with `invalid key (NRC 35)`.
- **Install Android Auto + CarPlay** — downloads the latest [valinet/nbt-aacp](https://github.com/valinet/nbt-aacp) release, verifies its SHA-256, and installs it into the spare of the head unit's two slots (the running slot is left intact). The app loads via the HMI plugin every boot, so **CarPlay/AA is permanent** even though the SSH unlock is temporary.
- **Restart / close** helpers.

Wired CarPlay works out of the box after install. **Wireless** needs extra hardware (a supported USB Wi-Fi stick or a Radxa ZERO 3W bridge board) — see [NOTES.md](NOTES.md).

### Permanent SSH (optional) — [`ssh-patch/`](ssh-patch/)

The ENET unlock above is temporary (gone on reboot). For **permanent** root SSH on **port 31** that survives reboots, there's a USB HU Tool patch in [`ssh-patch/`](ssh-patch/) — copy its `.BIN` to a FAT32 stick and run the iDrive software-update. It's independent of CarPlay (CarPlay persists on its own either way). See [ssh-patch/README.md](ssh-patch/README.md), including how to turn it off and its firewall caveat.

## Requirements

- An **original NBT** head unit (iDrive 4). Not EVO.
- A **USB-to-Ethernet adapter** + an **ENET (OBD or direct) cable** to the car. On Apple Silicon Macs the ASIX AX88179 needs the ASIX driver.
- **Node.js ≥ 18** and **git**.
- Car **ignition on** (engine may be off), ENET connected, during every step.

## Setup

```sh
./setup.sh          # clones myNBT-iD4-Apps and installs ssh2
```

## Usage

```sh
# 1. Read-only: confirm the unit is reachable and compatible (changes nothing)
npm run state

# 2. Open SSH over ENET (temporary, port 22). Prints the ready-to-use ssh login command.
npm run unlock

# 3. Install Android Auto + CarPlay into the spare slot, then restart to activate
npm run install-carplay -- --restart

# optional: restart the head unit
npm run restart
# optional: cleanly close the temporary debug SSH (a reboot also closes it)
npm run close
```

After the restart, on the car: **hold the BACK button** on the iDrive controller to open the app; **plug your phone in by USB** (iPhone → CarPlay, Android → Android Auto).

### Config (environment variables)

| Var | Default | Meaning |
|---|---|---|
| `GATEWAY` | `169.254.49.33` | ENET diagnostic gateway / HU diag IP |
| `HU_IP` | `169.254.199.99` | Head-unit IP where SSH listens |
| `LOCAL` | auto | Your ENET adapter's `169.254.x.x` address |
| `SSH_PORT` | `22` | `22` = temporary debug SSH, `31` = permanent srm patch |
| `SSH_USER` | `root` | |
| `SSH_PASS` | `ts&SK412` | NBT factory root password (public default) |
| `MYNBT_REPO` | `./myNBT-iD4-Apps` | Path to the cloned myNBT repo |
| `PKG` | — | Install a local `*-python.zip` instead of downloading |

Link-local addresses can change after a reboot; `npm run state` re-discovers the unit.

## Credits

The method and the code this wraps are the work of others, under their own licences:

- **[mmsa-tech/nbt-tool](https://github.com/mmsa-tech/nbt-tool)** — the original-NBT ENET SSH Seed/Key unlock.
- **[Kammelleon/myNBT-iD4-Apps](https://github.com/Kammelleon/myNBT-iD4-Apps)** — the Apps Manager and installer modules this wraps (GPL-3.0 / PolyForm-Noncommercial).
- **[valinet/nbt-aacp](https://github.com/valinet/nbt-aacp)** — the Android Auto + CarPlay head-unit software (and the wireless bridge), with JayJay3071 and Sq00ky.

Not affiliated with or endorsed by BMW, Apple, or Google. BMW, iDrive, CarPlay and Android Auto are trademarks of their owners.

## Licence

GPL-3.0-only (matching the upstream projects it builds on). See the upstream repos for their full terms, including the PolyForm-Noncommercial terms on parts of myNBT.
