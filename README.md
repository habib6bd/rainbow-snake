# Rainbow Snake 🐍🌈

A bright, friendly snake game for kids aged 4–10. It works fully offline, with no ads, purchases, tracking or links.

Built with Capacitor 9 + TypeScript + Vite + HTML5 Canvas. All art is drawn in code and all sounds are made with Web Audio.

## Play it in the browser

```bash
npm install
npm run dev
```

Open the address it prints. Controls: swipe, click-drag, arrow keys or WASD. Space or Esc pauses.

## Tests and type check

```bash
npm test            # unit tests: movement, collision, scoring, unlocks, save data
npm run typecheck   # TypeScript strict mode
```

## One-time setup for building the Android app

You need Node 24+, JDK 21 and the Android SDK (platform 37). If you have Android Studio 2026.1.4+, it already includes the JDK and SDK, so you can skip to "Build the APK".

Without Android Studio (no root needed; this is how this machine was set up):

```bash
# JDK 21 (Eclipse Temurin)
mkdir -p ~/.local && cd ~/.local
curl -L -o jdk.tar.gz "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse"
tar -xzf jdk.tar.gz && rm jdk.tar.gz && mv jdk-21* jdk-21

# Android command-line tools + SDK
mkdir -p ~/Android/Sdk/cmdline-tools && cd ~/Android/Sdk/cmdline-tools
curl -L -o tools.zip https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip
unzip -q tools.zip && rm tools.zip && mv cmdline-tools latest
export JAVA_HOME=~/.local/jdk-21
yes | ~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager --licenses
~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"
```

Then add these lines to `~/.bashrc` so every terminal can find them:

```bash
export JAVA_HOME=~/.local/jdk-21
export ANDROID_HOME=~/Android/Sdk
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH
```

## Build the APK

```bash
npm run android:apk
```

This builds the web app, copies it into the Android project and runs Gradle. The APK ends up at:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

The first build downloads Gradle and takes a few minutes. Later builds are much faster.

## Install it on your phone

**Option A: USB cable (fastest)**
1. On the phone, turn on Developer options: Settings → About phone → tap **Build number** 7 times.
2. Settings → System → Developer options → turn on **USB debugging**.
3. Plug the phone in, accept the "Allow USB debugging?" prompt, then run:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```

**Option B: copy the file**
1. Copy `app-debug.apk` to the phone (USB file transfer, or any cable/drive you like).
2. Open it with the phone's Files app. Android will ask you to allow installs from that app; allow it once, then tap **Install**.

This is a *debug* build, signed with a local debug key. It's fine for your own devices. Publishing to the Play Store needs a release build with your own signing key.

## How to play

- **Easy** (circle arrows): the walls wrap around, so you come out the other side.
- **Normal** (bricks): walls stop the game.
- **Fun!** (rocks + star): sleepy rocks on the board, plus one more every 5 snacks.
- Snacks: 🍎 10, 🍌 10, 🍬 15, 🍦 15, 🍕 20 points.
- Power-ups (glowing bubbles): 🌈 **rainbow** gives double points, 🐢 **turtle** slows down, 🧲 **magnet** pulls food to you. Each lasts 8 seconds.
- Every 30 points earns a ⭐. Stars unlock new snake skins and worlds (jungle, candy land, underwater, space) in the paint-palette menu.
- The arrow-pad button on the home screen shows or hides the on-screen arrows.
- The game pauses on its own when the app goes to the background. The Android back button pauses, then goes home.

## Project layout

```
src/
  game/      pure game logic (no DOM): movement, collisions, food, power-ups, speed, unlock rules
  render/    canvas drawing: snake + face, food art, themes, particles/confetti
  input/     swipe, keyboard and arrow buttons
  audio/     Web Audio sound effects and music
  storage/   save data (high scores, stars, unlocks, settings) via @capacitor/preferences
  ui/        skin / world preview pictures
  platform.ts  Android back button, background pause, splash screen
  main.ts      screens and the game loop
tests/       Vitest unit tests
scripts/make-assets.mjs   draws the app icon + splash (run `npm run assets` after changing it)
android/     the native Android project (Capacitor)
```

## Kid safety and privacy

- The Android app requests **no permissions**, not even internet access, so it cannot go online. The only manifest entry is a private, signature-level permission AndroidX adds for its own internal use; users never see it.
- No ads, in-app purchases, analytics, accounts, links or external fonts.
- Saved data (scores, stars, chosen skin) stays on the device, and Android cloud backup is turned off for the app.

Note: `npm audit` reports advisories in `@capacitor/cli` and `@capacitor/assets` dependencies. Those are build tools that run only on your computer; none of that code ships inside the app.
