# Parkrun Volunteer Utilities
Things to make it easier for parkrun volunteers, which is... right now... one thing!

## Milestones
Getting a list of milestones that are nice to celebrate for an upcoming Parkrun can be a horrible time consuming task, which is prone to error. Now it's prone to less error! Or maybe it's just now prone to computer error.



![Screenshot 2022-06-05 at 18 02 48](https://user-images.githubusercontent.com/1110640/172061820-23d7257d-27df-4496-b20f-90508a7c3a42.png)

# Installation

## Windows 10/11
Download the latest EXE file from the [release page](https://github.com/RobeeeJay/parkrun-volunteer-utils/releases), put it anywhere you want it to live and run it from there

## MacOS
You'll need MacOS 13 (Ventura) or newer.

Either download the DMG file from the [release page](https://github.com/RobeeeJay/parkrun-volunteer-utils/releases) and install it to your Applications folder from that, or you can download the ZIP file and extract it from there and put it somewhere you like. The same download works on both Intel and Apple silicon Macs.

Releases up to and including 1.0.1 aren't signed, so MacOS will refuse to open those until you give them permission by following [these instructions](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) on the Apple website. This used to say that maybe one day I would join the Apple Developer Program... well, that day came! Anything newer is signed.

# Building A Signed MacOS Release
Signing on its own isn't enough. Apple also has to scan the app and issue a ticket for it, which they call notarizing, and without that MacOS blocks a downloaded app even when the signature is perfectly good.

You need a "Developer ID Application" certificate in your keychain, which electron-builder finds by itself, and an [app-specific password](https://support.apple.com/en-gb/102654) for your Apple ID. Store the password in your keychain once, and it will prompt you for it:

```sh
xcrun notarytool store-credentials parkrun-utils --apple-id <YOUR APPLE ID> --team-id <YOUR TEAM ID>
```

Then every release is:

```sh
APPLE_KEYCHAIN_PROFILE=parkrun-utils npm run app:mac
```

That builds the DMG and ZIP into `dist`, then checks that the app is signed, notarized and runs on both kinds of Mac. The check matters because electron-builder only mentions in passing that it skipped notarizing, and carries on as if all is well. If the last check fails, do NOT upload that build.
