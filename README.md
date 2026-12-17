# Forget Not

An Android app that builds a packing list for a trip. You answer a few questions (season, nights
away, where you sleep, activities...) and it puts together the list from your groups of gear.
Everything is stored on the phone and works without signal.

## What it does

- **Trips.** Answer the start-up questions and get a checklist grouped by section. Tick items as you
  pack, filter to "Night before" jobs (charge, fill...) or things still to buy, add one-off items,
  clone a past trip, or change the answers and let the list update.
- **Library.** Items live once and can sit in several groups (the head torch is in Lighting and is
  also a night-before job). Groups can contain sub-groups (Climbing › Trad rack). Each group and
  item can have an "Include when" rule, such as "Season: Summer" or "Nights away ≥ 1".
- **To buy.** Every item flagged "need to buy or sort out".
- **Setup.** Edit the start-up questions, send lists or a trip as a file (WhatsApp, email...),
  import a file someone sent you, back everything up.

The starter data comes from `list.txt` and lives in `src/model/seed.ts`.

## Run it on your phone

1. Install **Expo Go** from the Play Store.
2. On the laptop:
   ```bash
   pnpm install
   pnpm start
   ```
3. Scan the QR code with Expo Go. The phone and laptop need to be on the same Wi-Fi; if that does
   not work, use `pnpm start --tunnel`.

Edits to the code show up on the phone straight away.

### Install it as a real app

To install it like any other app (no laptop needed), build an APK with Expo's build service.
This needs a free Expo account:

```bash
pnpm eas login
pnpm eas build --platform android --profile preview
```

The `preview` profile in `eas.json` builds an installable APK rather than a Play Store bundle. The
build finishes in the cloud and gives you a link to download the APK onto the phone. Open it on the
phone and allow installs from the browser when Android asks. A newer build installs over the old one
and keeps your data.

`pnpm eas` runs the latest EAS CLI; it skips two install scripts of its dependencies that pnpm
would otherwise stop on.

## Checks

```bash
pnpm test        # logic tests (list building, rules, trips, sharing files)
pnpm typecheck
pnpm lint
```

## How the code is laid out

| Path | What it holds |
| --- | --- |
| `src/model/` | Plain TypeScript with no React: types, rules, list building, trips, sharing files, starter data. All tested in `model.test.ts`. |
| `src/store/store.ts` | The app's data, saved on the phone with SQLite. Screens change it through functions from `src/model`. |
| `src/app/` | Screens. Each file is a route (Expo Router); `(tabs)/` holds the four tabs. |
| `src/components/` | Shared UI pieces: the questions form, the rule editor, the picker dialog. |
| `src/lib/` | Theme, file sharing, confirm dialogs. |

## Sharing between phones

Each record has an id. When you import a file, records that are new get added, and for records
both phones have, the most recently edited copy wins. Two phones that both started from the
starter lists share the same ids, so sending lists back and forth keeps them in step.
