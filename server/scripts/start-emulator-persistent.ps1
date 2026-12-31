# Safe persistent Firebase Emulator launcher (Auth + Firestore)
# Automatically imports existing backup if present and exports on clean exit.
# Never deletes or overwrites backups with empty state.

$ErrorActionPreference = "Stop"
$backupDir = "f:\skillverse ai\server\src\data\emulator-backup"
$metaFile = Join-Path $backupDir "firebase-export-metadata.json"

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

if (Test-Path $metaFile) {
  Write-Host "[Emulator] Importing existing backup from $backupDir"
  npx --no-install firebase emulators:start --only auth,firestore --project skillverse-45dfc --import="$backupDir" --export-on-exit="$backupDir"
} else {
  Write-Host "[Emulator] No existing firebase-export-metadata.json found; starting fresh and will export on exit."
  npx --no-install firebase emulators:start --only auth,firestore --project skillverse-45dfc --export-on-exit="$backupDir"
}
