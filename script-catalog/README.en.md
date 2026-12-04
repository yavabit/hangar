# Hangar script catalog

[Русский](README.md)

This directory contains publicly available script examples. The catalog is not bundled with the installer: installed versions of Hangar fetch the manifest and selected script from this repository's `master` branch. Development builds use the local copy.

## Add a script to Hangar

1. Open **Scripts → Script catalog** in Hangar.
2. Choose an operating system and category, open an entry, and review its code.
3. Choose **Add to my scripts**, adjust the path, description, or parameters if needed, and save a local copy.

Hangar does not run scripts automatically or update your copy when the catalog changes. Installed versions need access to GitHub to load the catalog. SHA-256 detects a mismatch between the downloaded file and manifest; it is not a digital signature and does not establish that the code is safe. Review scripts before running them.

Hangar records the source version's SHA-256 when a script is added. The catalog icon indicates whether the local content matches that version; BOM and CRLF/LF differences are ignored. Missing fingerprints and unavailable files have separate states. You can copy the original fingerprint from the script's properties. Later catalog changes do not affect this comparison.

## Structure

- [`catalog.v2.json`](catalog.v2.json): manifest for the current format.
- [`scripts/windows/`](scripts/windows/): Windows examples.
- [`scripts/unix/`](scripts/unix/): examples shared by Linux and macOS. Platform-specific directories can be added if needed.
- [`check.mjs`](check.mjs): manifest, file, and fingerprint validation.
- [`catalog.json`](catalog.json): legacy format with inline code, retained for already released versions. Add new entries to `catalog.v2.json`; the old catalog is not updated automatically.

## Propose a script

In Hangar, choose **Propose to catalog** on your own or a modified script. Review the code and metadata, then save the prepared script file and `entry.json`. Copy the file and entry into your repository clone, run the checks below, and create a pull request manually.

1. Add the file under the appropriate `scripts/` subdirectory. Save it as UTF-8 with LF line endings, at most 1 MiB. Its extension must match its type: `ps1`, `bat`, `cmd`, or `sh`.
2. Add an entry to the `scripts` array in `catalog.v2.json`. The `id` must be unique and contain lowercase Latin letters, digits, and hyphens. Use a unique `path` relative to `script-catalog/`, containing lowercase Latin letters, digits, hyphens, and underscores.
3. Provide a name, description, category, supported platforms (`win32`, `linux`, `darwin`), type, and lowercase SHA-256 of the file. Do not include secrets.
   When translations are available, add `localizations`, for example `"en": { "name": "…", "description": "…", "category": "…" }`. Hangar falls back to the original fields when the selected language is not present.
4. Check the script on the claimed platforms, run `node script-catalog/check.mjs` from the repository root, and open a pull request. Describe its purpose, dependencies, and checks performed.

Example entry for [`scripts/unix/unix-disk-space.sh`](scripts/unix/unix-disk-space.sh):

```json
{
  "id": "unix-disk-space",
  "name": "Свободное место на дисках",
  "description": "Показывает свободное место подключённых файловых систем.",
  "category": "Система",
  "platforms": ["linux", "darwin"],
  "type": "sh",
  "path": "scripts/unix/unix-disk-space.sh",
  "sha256": "9b5b6dd6b560779926f3521c722bcbe7124dc0fd3988e3604c838db40c87be65"
}
```

Calculate SHA-256 from the repository root:

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath 'script-catalog/scripts/unix/unix-disk-space.sh').Hash.ToLowerInvariant()
```

```bash
# Linux
sha256sum script-catalog/scripts/unix/unix-disk-space.sh

# macOS
shasum -a 256 script-catalog/scripts/unix/unix-disk-space.sh
```

Copy only the hexadecimal hash, without the filename. Whenever the script bytes change, update `sha256` in the same pull request; otherwise Hangar will refuse to display it. Git enforces LF for `scripts/` through `.gitattributes`, so calculate the hash after saving with LF.
