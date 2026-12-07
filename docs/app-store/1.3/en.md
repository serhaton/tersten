# App Store metadata – English (U.S.) – version 1.3

1.3 is the holiday release: a holiday icon, the Christmas theme picked when the app opens in season, new Christmas and New Year words, an optional reminder on December 31, and a choice of 1 to 9 rounds per game (3 by default).
Name and subtitle stay as in `docs/app-store/1.2/en.md`, keywords as in `docs/app-store/1.2.1/en.md`.
The description stays as in 1.2 too, except that a game is no longer always six rounds: "Six-round games", "Play six rounds" and "after six rounds" should become "Games with a score", "Play a game" and "at the end of the game" (lines 26, 40, 55 and 74 of the 1.2 file). The six languages in `docs/app-store/1.2.1/new-languages.md` say "six rounds" as well.

URLs move to the 1.3 pages: https://serhaton.com/tersten/1.3/en/index.html, support.html, privacy.html (the other store languages use the English pages). Screenshots: `store-screenshots/1.3`.

## What's New in This Version (max 4000)

```
Happy holidays!

• More Christmas and New Year words: countdown, fireworks, mistletoe and more
• Until New Year, the app opens on the Christmas theme
• New Year's Eve reminder: if you like, we'll nudge you on the evening of December 31
• Pick the length of a game: 1 to 9 rounds
• A new holiday icon
```

## Promotional text (max 170)

```
For everyone at the table this Christmas and New Year's Eve: say a word, hear it backwards, copy it and flip it back. You pick the rounds. New holiday words inside.
```

## In-App Event

App Store Connect > In-App Events. The event should become visible after 1.3 is live: its link uses the `tersten://` scheme, which arrives with 1.3.

| Field | Value |
|---|---|
| Reference name | New Year 2027 |
| Event name (max 30) | `New Year's Eve, Backwards` |
| Short description (max 50) | `Say it backwards. Can the table guess the word?` |
| Long description (max 120) | `Play with holiday words: hear them backwards, copy the sound, flip it back. How does "Happy New Year" sound in reverse?` |
| Badge | Special Event |
| Event deep link | `tersten://` |
| Purpose | Appropriate for all users (including bringing back lapsed users) |
| Priority | High |
| Start – end | December 24, 2026 00:00 – January 2, 2027 23:59 |
| Publish start | As soon as approved (at most 14 days before the start) |
| Countries | All |
| Media | Event card 1920×1080, event details page 1080×1920 |

## App Review information – Notes for version 1.3 (max 4000)

```
Version 1.3 is the holiday update to Say It Backwards ("Backwards" on the Home Screen in English, "Tersten" in Turkish), a party game: one player records a word, the other hears it backwards and imitates it, and the app reverses the imitation so both can guess. The game itself is unchanged.

NEW
- Holiday app icon (the same icon with a Santa hat and snow).
- From December 1 to January 6 the app opens with the "Christmas" word theme picked and lists it first. The player can pick any other theme as before.
- More words in the Christmas theme.
- Optional reminder for New Year's Eve. Until 8 pm on December 31, the home screen shows a row "Remind me on New Year's Eve" under the word themes. Only when the player taps it does the app ask for notification permission, and then it schedules ONE local notification for December 31 at 8 pm. The app never asks for this permission by itself. It does not use push notifications: there is no push entitlement, no device token and no server, and nothing leaves the device.
- Game length. On the home screen, next to "Two players, one device", under "Two players, one device", the − and + buttons set the number of rounds, from 1 to 9. The default is now 3 (it was fixed at 6).
- Full-screen ad timing. An ad still comes after every third finished round, and now also at the end of a two-player game. It appears as soon as the round ends, when the player taps "Got it" or "Missed", instead of when the next round is started; nothing is playing or recording at that moment. Two ads never come close together: a third-round ad is left out when the game ends in the next round, and a game-end ad needs at least two rounds since the last ad. With the default 3 rounds this is one ad per game. "Restart round" on the guess screen, after the imitation has been played back, counts as a finished round for the ads (not for the score).
- The player names sheet has a shorter hint.
- A URL scheme (tersten://) that only opens the app; it is used by the in-app event.

HOW TO TEST THE REMINDER
1. On the home screen, tap "Remind me on New Year's Eve" at the bottom of the card and allow notifications.
2. The row changes to "We'll remind you on December 31". The notification arrives on December 31 at 8 pm device time.
3. If permission is denied, the row says "Notifications are off. Tap to turn them on." and opens the app's page in Settings.

UNCHANGED
Microphone use, Google AdMob with Google's consent form (UMP) as the only third-party services, no account, no purchases, no user content shared. How to test the game: see the notes for 1.2.1.

DEVICES
Universal, iOS/iPadOS 16.4 or later.

Privacy policy: https://serhaton.com/tersten/1.3/en/privacy.html
Support: https://serhaton.com/tersten/1.3/en/support.html
```
