# Parkrun Volunteer Utilities
Things to make it easier for parkrun volunteers, which is... right now... one thing!

## Milestones
Getting a list of milestones that are nice to celebrate for an upcoming Parkrun can be a horrible time consuming task, which is prone to error. Now it's prone to less error! Or maybe it's just now prone to computer error.

Paste in the address of your event's latest results page, and you'll get everyone who is one run (or possibly one volunteering stint) away from a milestone, ready to copy or print.

![The milestones list, with invented names](docs/milestones.png)

# Installation

## Windows 10/11
Download the latest EXE file from the [release page](https://github.com/RobeeeJay/parkrun-volunteer-utils/releases), put it anywhere you want it to live and run it from there

## MacOS
You'll need MacOS 13 (Ventura) or newer.

Either download the DMG file from the [release page](https://github.com/RobeeeJay/parkrun-volunteer-utils/releases) and install it to your Applications folder from that, or you can download the ZIP file and extract it from there and put it somewhere you like. The same download works on both Intel and Apple silicon Macs.

Releases up to and including 1.0.1 aren't signed, so MacOS will refuse to open those until you give them permission by following [these instructions](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) on the Apple website. This used to say that maybe one day I would join the Apple Developer Program... well, that day came! Anything newer is signed.

# Building A Signed MacOS Release
Signing on its own isn't enough. Apple also has to scan the app and issue a ticket for it, which they call notarizing, and without that MacOS blocks a downloaded app even when the signature is perfectly good.

You need two things: a "Developer ID Application" certificate in your keychain, which electron-builder finds by itself, and an App Store Connect API key, which is a `.p8` file. If you already have a key for notarizing another app, the same one works here. Tell the build where it is and who it belongs to:

```sh
export APPLE_API_KEY=~/Keys/AuthKey_XXXXXXXXXX.p8
export APPLE_API_KEY_ID=XXXXXXXXXX
export APPLE_API_ISSUER=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

The key ID is the part of the file name after `AuthKey_`. The issuer ID is on the same App Store Connect page as the keys, under Users and Access, then Integrations. Keep the `.p8` file OUT of this repository, because it can notarize anything in your name.

Then every release is:

```sh
npm run app:mac
```

That puts the DMG and ZIP into `dist`, and it waits on Apple twice, once for the app and once for the DMG around it. It finishes by checking that both are signed and notarized, and that the app runs on both kinds of Mac. The checks matter because electron-builder on its own only mentions in passing that it skipped notarizing, and carries on as if all is well. If anything fails, do NOT upload that build.
