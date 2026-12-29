#!/bin/bash
# Builds, signs and notarizes the Mac release, then checks the result.
# README.md, "Building A Signed MacOS Release", says where the three values
# come from.
set -euo pipefail
cd "$(dirname "$0")/.."

for name in APPLE_API_KEY APPLE_API_KEY_ID APPLE_API_ISSUER; do
  if [ -z "${!name:-}" ]; then
    echo "$name is not set. Without it the app would not be notarized." >&2
    exit 1
  fi
done
credentials=(--key "$APPLE_API_KEY" --key-id "$APPLE_API_KEY_ID" --issuer "$APPLE_API_ISSUER")

# Ask Apple something harmless first, so a wrong ID fails before the build.
xcrun notarytool history "${credentials[@]}" >/dev/null

rm -f dist/*.dmg
npx electron-builder --mac --publish never

# electron-builder notarizes the app but not the disk image around it, and
# Gatekeeper judges a downloaded image as a file of its own.
dmg=(dist/*.dmg)
xcrun notarytool submit "${dmg[0]}" "${credentials[@]}" --wait --timeout 30m
xcrun stapler staple "${dmg[0]}"

node --test "test/packaged/*.test.js"
