# USB SSH patch (permanent, port 31)

`UPD12345.BIN` is a **HU Tool "NBT-SSH" patch** for the original NBT. It enables **permanent root SSH on port 31** that survives reboots — a different, complementary mechanism to the temporary ENET Seed/Key unlock (`src/unlock-ssh.js`, port 22).

- **SHA-256:** `7cb83e5524aa8921fa698e1cd21b4bac23c3110324196171866dfa1f6799d711` (10240 bytes)
- **What it is:** a GNU tar container with `srm.cfg` + `libsrm.so` (ELF 32-bit x86, QNX). On every boot `libsrm.so` runs `/bin/sshd -p 31` and `/bin/pfctl -d` (disables the firewall) via the head unit's SRM plugin loader (a symlink-traversal into `/var/opt/sys/`).
- **Generic:** not tied to any VIN or unit; the same file works on any original NBT.

> ⚠️ Experimental, at your own risk. Original NBT (iDrive 4) only, on a car you own.

## How to use

1. Format a USB stick **FAT32 (MBR)**. Copy `UPD12345.BIN` to its **root** (keep the name in the `UPDxxxxx.BIN` pattern). Remove macOS sidecars: `dot_clean -m /Volumes/<STICK>` and delete any `._UPD12345.BIN`.
2. Plug the stick into the car's USB. Ignition on.
3. iDrive → **Settings → Software update → Update software**. The "operation currently not available" / "update not possible" message is **normal** — nothing is flashed through the menu; the files are dropped silently.
4. Leave the stick in and let the head unit **fully sleep / reboot**. On the next boot `sshd` comes up on **port 31**.

Check from a computer on the ENET link:

```sh
nc -vz -G 3 169.254.199.99 31   # "succeeded!" = SSH open on port 31
```

Log in (legacy algorithms for the old OpenSSH), user `root`, password `ts&SK412`:

```sh
ssh -o HostKeyAlgorithms=+ssh-rsa -o KexAlgorithms=+diffie-hellman-group1-sha1 \
    -o Ciphers=+aes128-cbc -o MACs=+hmac-sha1 -o StrictHostKeyChecking=no \
    -o UserKnownHostsFile=/dev/null -p 31 root@169.254.199.99
```

## Turn it off

```sh
mv /var/opt/sys/srm.cfg /var/opt/sys/srm.cfg.off
```
then reboot. (Re-enable by moving it back.)

## Caveat

`libsrm.so` keeps the firewall down (`pfctl -d`), which breaks My BMW / remote services / BMW Online / the automatic clock while active. If you don't need permanent SSH, prefer the temporary ENET unlock in `../src/unlock-ssh.js` instead, which leaves the firewall alone.

Credit: HU Tool (BMW NBT community). This file was supplied by the repo owner; it is a generic community patch, not authored here.
