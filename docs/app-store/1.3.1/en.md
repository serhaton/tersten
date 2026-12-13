# App Store metadata – English (U.S.) – version 1.3.1

1.3.1 adds anonymous gameplay statistics (Google Analytics for Firebase). The game itself does not change.
Name, subtitle, keywords, description, promotional text and screenshots stay as in `docs/app-store/1.3/en.md`.

URLs move to the 1.3.1 pages: https://serhaton.com/tersten/1.3.1/en/index.html, support.html, privacy.html (the other store languages use the English pages). The Privacy Policy URL is also entered on the App Privacy page.

## What's New in This Version (max 4000)

No emoji: the App Store rejects it in this field.

```
Small improvements so we can keep making the game better. Happy New Year!
```

## App Review information – Notes for version 1.3.1 (max 4000)

```
Version 1.3.1 of Say It Backwards ("Backwards" on the Home Screen in English, "Tersten" in Turkish) adds Google Analytics for Firebase. Nothing else changes: the game, the ads and the New Year's Eve reminder work as in 1.3.

WHAT IS SENT
Anonymous gameplay events, used only to improve the game: a game started or left, the mode and word theme, a round finished (guessed or not, how long it took), a match finished (score difference), recording length and recording errors, settings changes, a full-screen ad shown. No voice recordings, no secret words, no player names, nothing the player types.

TRACKING
The app does not use App Tracking Transparency and does not ask for tracking permission, so the IDFA is not collected. The statistics are not linked to the user's identity and are not used for advertising. The App Privacy answers have been updated for Firebase Analytics.

UNCHANGED
Microphone use, Google AdMob with Google's consent form (UMP), no account, no purchases, no user content shared. How to test the game: see the notes for 1.2.1.

DEVICES
Universal, iOS/iPadOS 16.4 or later.

Privacy policy: https://serhaton.com/tersten/1.3.1/en/privacy.html
Support: https://serhaton.com/tersten/1.3.1/en/support.html
```

## App Privacy (App Store Connect → App Privacy)

Firebase Analytics adds the purpose **Analytics** to the data AdMob already declares, and possibly new types. For each row: add it if it is missing, and add **Analytics** to its purposes if it is already there. Keep AdMob's existing purposes.

| Category | Data type | Purpose to add | Linked to the user | Used for tracking |
|---|---|---|---|---|
| Location | Coarse Location | Analytics | No | No |
| Identifiers | Device ID | Analytics | No | No |
| Usage Data | Product Interaction | Analytics | No | No |
| Diagnostics | Other Diagnostic Data | Analytics | No | No |

Leave unchecked: Contact Info, User Content (including Audio Data: the recordings never leave the device), User ID, Precise Location, Purchases.
