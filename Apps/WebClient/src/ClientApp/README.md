# Health Gateway UI

React Native (Expo) rewrite of the Health Gateway client for iOS, Android and responsive web.

## Prerequisites

- Node 24 and npm (Expo 58 and React Native 0.88 need Node 22.13+ or 24.3+; CI uses 24.x)
- Xcode with an iOS simulator, CocoaPods (`pod`)
- Android Studio with an emulator, JDK 17 (`ANDROID_HOME` set)

## Run

```bash
npm install        # everything the web build needs; native tooling is only for ios/android
npm run web        # http://localhost:5002
npm run ios        # prebuilds ./ios (git-ignored), installs pods, builds and launches on a simulator
npm run android    # same for ./android and an emulator
```

Native builds choose their environment at run time. Development builds offer every environment and start on Local (the services on this computer, e.g. the Aspire host: `http://localhost:3025`; set `EXPO_PUBLIC_LOCAL_BASE_URL`, e.g. `http://192.168.1.20:3025`, for a phone on Wi-Fi). On Android, Local needs the emulator's localhost forwarded to this computer: see [Android port forwarding](#android-port-forwarding). Release builds offer what the released build allows; see [Environments in release builds](#environments-in-release-builds). The Security page's Environment section switches it, after a confirmation, and shows only when more than one environment is offered.

`npm run [ios/android] -- --device` lets you pick a specific simulator or physical device. iOS needs a free Apple developer signing identity in Xcode. Expo Go is **not** supported: the native OIDC redirect uses the custom `healthgateway://` scheme, which needs a real build.

### Environments in release builds

At start-up a release build asks Production's gateway for the last build released to the public on both stores: `GET https://hg.api.gov.bc.ca/api/mobileservice/environment`, which answers `{ "releasedBuild": 452 }` (`Apps/MobileEnvironment`; `environmentSelector.md` has the design). It always asks Production's gateway, whichever environment it's on.

| This app's build                                                   | Offered                                        | Starts on              |
| ------------------------------------------------------------------ | ---------------------------------------------- | ---------------------- |
| Above the released build (TestFlight, Play testing, store review)  | Development, Test, Production                  | Test                   |
| The released build or older, `null`, or no build number in the app | Production                                     | Production             |
| No answer (offline, slow past 3 seconds, rate-limited, unreadable) | the environment it last ran on, and Production | the one it last ran on |

A choice from the selector stands while it's offered; a build that is released forgets it. When a launch runs on another environment than the last one (a build was just released and moves from Test to Production, say), the app resets itself first, as switching does, so nothing carries from one environment to the next. Development builds (Aspire, `npm run ios`) skip all of this: every environment, starting on Local. To see it, use a release build (below).

**Release steps:** submit build N to both stores with manual release (App Store Connect) and managed publishing (Play Console) on, so reviewers get Test. Once both have approved it, set Production's `RELEASED_BUILD` to N on Gold and GoldDR (`Apps/MobileEnvironment/README.md`, "Set the released build"), check both answer N, then release it in both stores.

#### Trying it on a simulator

A local release build, pointed at Development's gateway, whose released build you can move. A Custom pipeline build works the same way, with `EXPO_PUBLIC_ENVIRONMENTS_BASE_URL` set in its build.

1. Set Development's released build below the number you'll build with, and check it (the answer is cached for up to 60 seconds):

    ```bash
    oc -n c8055e-dev set env deployment/dev-mobileenvironment-deployment RELEASED_BUILD=999
    curl -s https://hg.dev.api.gov.bc.ca/api/mobileservice/environment   # {"releasedBuild":999}
    ```

2. Build and run a release build with a build number above it, asking Development's gateway (from this folder; for Android, `npm run android:release`):

    ```bash
    BUILD_NUMBER=1000 \
    EXPO_PUBLIC_ENVIRONMENTS_BASE_URL=https://hg.dev.api.gov.bc.ca \
    npm run ios:release
    ```

    It asks which simulator or device to use (`npm run ios:release -- "iPhone 18 Pro Max"` names one). It needs no Metro (a release build carries its code) and installs as `hg.local`, replacing the dev build. Without `BUILD_NUMBER` a local build is build 0 (`version.json`), and without `EXPO_PUBLIC_ENVIRONMENTS_BASE_URL` it asks Production's gateway.

3. Change Development's `RELEASED_BUILD` and relaunch the app, a minute after each change:

    | `RELEASED_BUILD`                         | What the app does                                                                                    |
    | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
    | `999` (build 1000 is unreleased)         | Security → Environment lists Development, Test and Production, starting on Test                      |
    | `1000` (build 1000 is released)          | Production only, no Environment section; it resets itself first, as it moves from Test to Production |
    | unset (`oc … set env … RELEASED_BUILD-`) | Production only                                                                                      |

    An environment whose configuration can't load (Test, until it serves `WebClient.Mobile`) lands on the error page, whose **Change Environment** lists the same environments.

4. Afterwards, put the dev build back: **MobileBuild** in Aspire, or `npm run ios`. Set Development's `RELEASED_BUILD` back to what it was, or unset it.

### With Aspire

The Aspire host (`dotnet run --project Apps/AspireHost`, see its README) runs the services this app talks to and Metro, as the **ClientApp** resource: the web app is at http://localhost:5002 and the dev builds load from it, with hot reload. Don't run `npm run dev`, `npm run ios` or `npm run android` alongside it: they want port 5002 too. Two dashboard resources put the dev app on an emulator or simulator; neither runs until you press Start, and you start one of them, not both:

| Start           | When                                                                                                                                                                     | What it does                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MobileBuild** | The first time on an emulator or simulator, and after native changes: a native package, a config plugin, or native fields in `app.config.ts` (bundle ID, permissions, …) | Starts the device if needed, builds and installs the dev app, then opens it on Metro. A few minutes, more for iOS.                                                     |
| **MobileApp**   | Every other time                                                                                                                                                         | Starts the device if needed, waits for WebClient, then opens the installed dev app on Metro. Seconds. If the app isn't installed there, it says so: start MobileBuild. |

JavaScript changes, and the `app.config.ts` values the JavaScript reads (the version, `extra`), need neither: they come through Metro (restart **ClientApp** after an `app.config.ts` change). To relaunch the app, restart **MobileApp**; the device stays up.

The device comes from two settings of the Aspire host, read when it starts (environment variables, or `dotnet user-secrets set <name> <value> --project Apps/AspireHost`):

- `HG_MOBILE_PLATFORM`: `android` (default) or `ios` (macOS only).
- `HG_MOBILE_DEVICE`: the AVD or simulator by name, e.g. `Pixel_10_Pro_XL` or `iPhone 18 Pro Max` (a simulator UDID also works). Without one: a running one, else the first AVD, or the newest iOS's first iPhone.

An emulator or simulator these start is shut down when Aspire stops; one that was already running is left alone. iOS shows in Xcode 27's Device Hub (an older Xcode's Simulator app). A fresh install starts on Local, your Aspire services; to use another environment, choose it in Security → Environment (or **Change Environment** on the error page). Both resources run `scripts/mobile-dev.js` (`open` / `build`), which also works by hand with Metro running and the same two settings.

The Maestro end-to-end runs (`npm run e2e:*`, below) start their own Metro on 5002 and stop one already there, Aspire's included: stop **ClientApp** first, and restart it after.

### Android port forwarding

The Local environment's URLs all use `localhost`: the configuration (`http://localhost:3025/api/mobileservice/configuration`, the WebClient, as there is no Kong locally) and the service endpoints it lists (`serviceEndpoints`, e.g. GatewayApi on `http://localhost:3000/`). On an Android emulator, or a phone on USB, `localhost` is the device itself, so each of those ports is forwarded to this computer with `adb reverse`. Without the forwards, Local fails to load its configuration or, once logged in, every call fails (e.g. "Error retrieving user information"). The iOS simulator shares this computer's `localhost` and needs nothing.

**MobileApp** and **MobileBuild** (and `node scripts/mobile-dev.js open|build`) set these up each time they open the app: Metro (5002), the configuration (3025), and the port of each `serviceEndpoints` URL on `localhost`, once each, read from the running WebClient's configuration. Endpoints on other hosts (e.g. `https://hg.dev.api.gov.bc.ca/...`) need no forward.

When you start the emulator and the app yourself (`npm run android`, Android Studio), with the services and WebClient running, set them up by hand from this folder:

```sh
adb reverse tcp:5002 tcp:5002   # Metro
adb reverse tcp:3025 tcp:3025   # WebClient: the configuration
# each localhost service endpoint in the configuration, once per port
for port in $(curl -s http://localhost:3025/api/mobileservice/configuration | node -e '
    const endpoints = Object.values(JSON.parse(require("fs").readFileSync(0, "utf8")).serviceEndpoints ?? {});
    const ports = endpoints.map((e) => new URL(e)).filter((u) => ["localhost", "127.0.0.1"].includes(u.hostname)).map((u) => u.port);
    console.log([...new Set(ports)].join(" "));
'); do
    adb reverse tcp:$port tcp:$port
done
adb reverse --list              # check
```

- **More than one device attached:** add `-s <serial>` (from `adb devices`) to each `adb` command.
- **A phone on USB:** `npm run android:device` forwards the default Local ports (3000–3006 and 3025), then runs `expo run:android --device`.
- **Forwards don't survive** an emulator restart or the phone being unplugged: run them again, or restart **MobileApp**.
- **A configuration change** that moves an endpoint to a new port needs a forward for that port too.

## Release builds on a phone

A release build carries the app's code inside it, so the phone doesn't need Metro or your laptop once it's installed. These are local builds, with no EAS or Expo account.

Plug the phone in over USB, then run these in your own terminal, from this folder (`Apps/WebClient/src/ClientApp`). Rebuild each time you want code changes on the phone.

**iOS** (Developer Mode must be on, under Settings > Privacy & Security):

```sh
npm run ios:release
```

It asks which device to use: pick the phone.

- **Signing:** needs a signing identity in Xcode. `ios/` is git-ignored, so on a fresh checkout set `APPLE_TEAM_ID` before the first build, or choose the team in Xcode. A free Apple account's build stops opening after 7 days; a paid team's lasts as long as its provisioning profile.
- **If it stalls at "Connecting":** the build has already finished, so install it directly. Get the ID from `xcrun devicectl list devices`, and the `.app` path from the build output: `xcrun devicectl device install app --device <udid> <path to .app>`.

**Android** (USB debugging must be on, under Developer options; check the phone is listed by `adb devices`):

```sh
npm run android:release
```

- **Signing:** release builds use the debug key from `android/app/build.gradle`. That's fine on your own phone, but a store release needs a real key.
- **Installing the same build on another phone:** `adb -s <device> install -r android/app/build/outputs/apk/release/app-release.apk`.

**What's different from a development build:**

- **It replaces the dev build:** both use the local ID `hg.local` unless `APP_ENV` says otherwise, so a phone holds one or the other. Your login and saved copy normally carry over. Either installs beside the store app (`ca.bc.gov.myhealth`).
- **Environment:** a release build offers what the released build allows (see [Environments in release builds](#environments-in-release-builds)) and never Local. A local release build is build 0 (`version.json`) unless `BUILD_NUMBER` is set, so it gets Production only; build it with `BUILD_NUMBER` above the released build for the selector. Normal use on Production counts in Production analytics.
- **Errors:** no red or yellow error boxes, so reproduce problems on a dev build.

## Configuration

Runtime configuration is fetched from Health Gateway on every platform. Native asks the selected environment's API gateway (Kong), `<apiBaseUrl>/api/mobileservice/configuration` (`src/config/environments.ts`): `https://hg.api.gov.bc.ca`, `https://hg.test.api.gov.bc.ca`, `https://hg.dev.api.gov.bc.ca`, or `http://localhost:3025` for Local, where the WebClient answers the same path itself. Kong routes that path to the WebClient's `ConfigurationController` (`Tools/Kong/mobileservice.tmpl`), which gives the same answer as its `/configuration`. Its `serviceEndpoints` are absolute addresses, as the web client needs them. A saved offline copy is kept per configuration address, and copies under an address no environment uses are removed after a load. Web uses `EXPO_PUBLIC_WEB_CLIENT_BASE_URI` + `configuration`, as the web client does: `.env.development` sets it to `http://localhost:3025/` for local runs, and without it the app asks the server that hosted it. `app.config.ts` reads `APP_ENV` at build time for the native app name and bundle ID / package: unset or `local` gives a local build ("HG Local", `hg.local`); `dev`, `test` or `prod` gives the store identity ("Health Gateway", `ca.bc.gov.myhealth`, the listings taken over from the old apps). There's one store build for every environment, so the pipelines set `APP_ENV=prod`. After changing it, run `npm run native:prebuild -- --clean` so `ios/` and `android/` pick up the new ID.

## Keycloak prerequisites (team-owned, dev realm `health-gateway-gold`, client `hg`)

The dev server runs on port **5002** because `http://localhost:5002` is already registered on the `hg` client for web development. Only the native custom-scheme entries still need to be added:

| Setting                         | Add                                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valid Redirect URIs             | `http://localhost:5002/*` (the check-sso fallback returns to whichever page was loaded), `healthgateway://loginCallback`, `healthgateway://logoutComplete` |
| Valid Post Logout Redirect URIs | `http://localhost:5002/logoutComplete`, `healthgateway://logoutComplete`                                                                                   |
| Web Origins                     | `http://localhost:5002`                                                                                                                                    |

## Authentication design

- Web: `keycloak-js` (same as the existing web client), PKCE S256. Tokens live only in memory, as in the old Vue app, so every page load runs `check-sso` again. It first tries a hidden iframe (`public/silent-check-sso.html`). When the browser blocks third-party cookies (Safari, Firefox strict, Brave) the iframe cannot see Keycloak's session, and keycloak-js falls back to a full-page `prompt=none` redirect that returns to the same page. That fallback runs only when this browser was signed in at its last load (a non-secret `hg.auth.hadSession` flag in `localStorage`, cleared at sign-out), so anonymous visitors never leave the site on load; a tab that just redirected does not redirect again, so it cannot loop. Callbacks are `/loginCallback` and `/logoutComplete`.
- Native: `expo-auth-session` PKCE S256 with an **ephemeral** auth session (`preferEphemeralSession: true`), so iOS shows no "wants to use … to sign in" sheet and no cookies are shared with Safari. Tokens live in `expo-secure-store`. Logout posts the refresh token to Keycloak's end-session endpoint; no browser is opened.
- The identity-provider list, feature toggles and service endpoints all come from the configuration.

## Analytics (Snowplow)

Same collector, app id, schema and event vocabulary as the web client (`src/constants/tracking.ts` is a port of its `plugins/extensions.ts`). It is on unless switched off, locally too, as the old Vue client was; these are the defaults (`.env.example`), and `EXPO_PUBLIC_SNOWPLOW_ENABLED=false` in your `.env` switches it off:

```dotenv
EXPO_PUBLIC_SNOWPLOW_ENABLED=true
EXPO_PUBLIC_SNOWPLOW_COLLECTOR=spt.apps.gov.bc.ca
EXPO_PUBLIC_SNOWPLOW_APP_ID=Snowplow_standalone
```

Web uses `@snowplow/browser-tracker` (page view per route, activity ping, link clicks); native uses `@snowplow/react-native-tracker` (page view per route, addressed on the selected environment's host). When disabled, events are only logged at debug level.

## End-to-end (Maestro)

Flows live in `tests/maestro/`, grouped by function:

| Folder          | Covers                                                               |
| --------------- | -------------------------------------------------------------------- |
| `account/`      | Profile, Feedback                                                    |
| `auth/`         | Register, Virtual Patient Portal hand-off                            |
| `connectivity/` | Offline, pull to refresh (Android only)                              |
| `home/`         | Home tiles, Add Quick Link                                           |
| `navigation/`   | Logo, hiding header, tab bar, signed-out menu                        |
| `onboarding/`   | First-launch intro                                                   |
| `records/`      | Health Records, Dependents, Services, Download, protective word      |
| `settings/`     | Dark Mode, Security page, Environment                                |
| `subflows/`     | Shared steps called by flows (log in/out, intro, environment, links) |
| `tools/`        | Manual helpers, not tests                                            |

`config.yaml` makes `maestro test tests/maestro` run every group, leaving out `subflows/` and `tools/`. Runs write screenshots, `metro.log` and JUnit reports to `out/` (git-ignored). Flows only open forms and cancel them: none adds, removes, sends or resets anything, except the two tagged `resetsApp` (`settings/environment` and `onboarding/onboarding`), which switch environment. That is a Reset App, so it logs you out.

**Everything in one go:**

```sh
npm run e2e:ios                                              # the booted simulator, or iPhone 16 Pro
npm run e2e:ios -- "iPhone Duo"                              # a simulator by name or id, booted if needed
npm run e2e:android                                          # the running emulator, or the first AVD
HG_ANDROID_AVD=Pixel_10_Pro_XL npm run e2e:android           # an emulator by AVD, started if needed
```

Each one uses the booted simulator or running emulator, or starts one (`HG_IOS_SIMULATOR`, default "iPhone 16 Pro"; `HG_ANDROID_AVD`, default the first AVD listed). It always starts a fresh Metro on 5002, stopping one already there, so the run tests the current code (`HG_METRO_CLEAR=1` also clears its cache), and stops it at the end. Only one run at a time. It opens the installed dev build on Metro, logs in once (skipping the signed-in flows if that fails, rather than letting each try), then runs the signed-in flows, the protective word flow, the signed-out flows and the two `resetsApp` flows, in that order, through `scripts/maestro-test.sh`. A failed phase doesn't stop the next. It ends with a summary, and leaves `metro.log` and a JUnit report per phase in `tests/maestro/out/`. It needs `credentials.env`, the dev build installed, Development as the app's environment and Device Security off. An Android emulator with a screen lock must be unlocked: the run wakes it, and waits up to 3 minutes for you to unlock it (until then Android can't open the app). Every link a flow opens goes through `subflows/open-link.yaml`: iOS 18 and earlier ask "Open in …?" each time, so for those simulators the run passes `HG_LINK_PROMPT=true` and the step taps Open. The app can start logged in or out: `start-signed-in` logs in and `start-signed-out` logs out as needed. They reuse the running app instead of relaunching it for every flow: logged in, they get back to Home by the `healthgateway://home` link, and logged out, to the landing page by `healthgateway://`. They only ask Maestro questions whose answer is usually "yes", as each "no" costs it up to 7 seconds. The app keeps its login across launches, so a run logs each account in once. Every flow also ends where the next one starts, and checks it: `subflows/end-signed-in.yaml` (Home, by the app's `healthgateway://home` link, whether the tabs are a bottom bar or the iPhone Duo's rail) or `subflows/end-signed-out.yaml` (the landing page, by the app's `healthgateway://` link, which also leaves pages like the VPP hand-off). As a safety net, the start steps relaunch the app when they can't recognise the screen, such as a menu or dialog a failed flow left open. `subflows/ensure-development.yaml` puts the app back on Development (logging out and skipping the intro as needed): the test logins only exist there. `maestro-all.sh` runs it once at the start, inside `subflows/prepare-run.yaml` (one Maestro start that also accepts an iOS "Open in" sheet, waits for the bundle, and stops the run with an explanation if Device Security is on in the app on that device), and the two `resetsApp` flows run it when they end, pass or fail.

**Protective word:** `records/protective-word.yaml` (tag `protectiveWord`) logs in as a second account whose PharmaNet medications are protected (`MAESTRO_HG_PROTECTED_USERNAME`, `MAESTRO_HG_PROTECTED_PASSWORD`), enters `MAESTRO_HG_PROTECTIVE_WORD` in the "Restricted PharmaNet Records" dialog, and logs out. It passes only when a medication then shows on the timeline (the dialog closing isn't enough: it also hides while a word is checked); on Android a wrong word is tried first and must be refused. It fails, naming the keys, while they are empty.

**Before running**

1. Start Metro (`npm start`) and open the dev build on a simulator or emulator. Android: `adb reverse tcp:5002 tcp:5002`.
2. Pass the intro once. List device IDs with `xcrun simctl list devices booted` and `adb devices`.
3. Keep your hands off that device while a flow runs, and don't use a phone you need.
4. `signedOut` flows need the app logged out. `signedIn` flows start through `subflows/start-signed-in.yaml`, which logs in with the Keycloak provider from `credentials.env` when the app is on the landing page (run them through `scripts/maestro-test.sh`). They need Development, a registered test account with the current terms accepted, and Device Security off, as no flow can pass the device prompt. Run `signedIn`, then log out for `signedOut`, and run the two `resetsApp` flows last.

**Running**, with `<device>` as the device ID:

```sh
maestro --device <device> test tests/maestro --include-tags=signedIn --exclude-tags=android   # iOS
maestro --device <device> test tests/maestro --include-tags=signedIn                          # Android
maestro --device <device> test tests/maestro --include-tags=signedOut --exclude-tags=resetsApp
maestro --device <device> test tests/maestro/settings/environment.yaml                        # resets the app
maestro --device <device> test tests/maestro/onboarding/onboarding.yaml                       # resets the app
maestro --device <device> test tests/maestro/records                                          # one group
maestro --device <device> test tests/maestro/navigation/tabs-check.yaml                       # one flow
pkill -f maestro                                                                              # after every run
```

`pkill` matters on iOS: Maestro's driver otherwise keeps blocking manual input. Results and failure screenshots are in `~/.maestro/tests/`, newest folder last; screenshots the flows take are in `tests/maestro/out/`.

**Android only** (tagged `android`): `connectivity/offline` (Maestro can only change airplane mode there) and `connectivity/pull-to-refresh` (on iOS it did not catch the 1.2 second pill).

**Test login (`credentials.env`):** copy `credentials.env.example` to `credentials.env` (git-ignored) and fill in a BC Services Card test login for Development. Run flows through `scripts/maestro-test.sh` instead of `maestro`, with the same arguments, from `ClientApp/`, for example `scripts/maestro-test.sh --device <device> test tests/maestro --include-tags=signedIn`. It hands the `MAESTRO_*` values to the flows through the environment and prints `********` in place of the passwords and the protective word (usernames are not secret, so they show). Maestro's own run folders under `~/.maestro/tests/` can still hold what was typed, so don't share them.

**Maestro Studio:** open the `tests/maestro` folder itself, so the flows' `../subflows/` paths resolve. Studio does not read `credentials.env`, so flows that log in themselves only run from the script.

## Project layout

| Folder                       | Contents                                               |
| ---------------------------- | ------------------------------------------------------ |
| `assets/`                    | Fonts, images, sounds                                  |
| `modules/hg-legacy-cleanup/` | Native module that removes the old apps' data          |
| `modules/hg-secure-vault/`   | Native module for biometric-locked encryption          |
| `plugins/`                   | Expo config plugins                                    |
| `public/`                    | Static web files (silent SSO page, favicon, web fonts) |
| `scripts/`                   | Web build, version bump, Maestro runners, dev device   |
| `src/app/`                   | Expo Router routes (thin files)                        |
| `src/components/`            | UI primitives (`common/`) and site shell (`site/`)     |
| `src/config/`                | Native environments                                    |
| `src/constants/`             | Shared constants                                       |
| `src/hooks/`                 | React hooks                                            |
| `src/models/`                | Data models                                            |
| `src/navigation/`            | Root navigator, route guard, menu                      |
| `src/services/`              | API, auth, HTTP, analytics                             |
| `src/stores/`                | Zustand stores                                         |
| `src/theme/`                 | Design tokens (also used by Tailwind)                  |
| `src/types/`                 | CSS and SVG type declarations                          |
| `src/utils/`                 | Helpers                                                |
| `src/views/`                 | Screens, and route layouts (`layouts/`)                |
| `tests/maestro/`             | Maestro end-to-end flows                               |
| `tests/unit/`                | Jest unit tests                                        |

`android/` and `ios/` (prebuild) and `dist/` (web export) are generated and git-ignored.

## Scripts

Run each one from this folder (`Apps/WebClient/src/ClientApp`) as `npm run <script>`. Arguments after `--` go to the command underneath, for example `npm run ios -- --device`. Settings such as `BUILD_NUMBER` go in front, as environment variables: `BUILD_NUMBER=263 npm run ios:release`.

**Run the app**

| Script            | Runs                                            | Typical use                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `start`, `dev`    | `expo start --port 5002`                        | `npm start`: Metro alone, for a dev build that's already installed. Not alongside Aspire's **ClientApp**, which also uses 5002.                                                                                                                                                                                                                                                                                                                                                |
| `web`             | `expo start --web --port 5002`                  | `npm run web`: the web app at http://localhost:5002.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ios`             | `expo run:ios --port 5002`                      | `npm run ios`: builds and installs the dev build on a simulator, then starts Metro. `npm run ios -- --device` picks the simulator or phone.                                                                                                                                                                                                                                                                                                                                    |
| `android`         | `expo run:android --port 5002`                  | `npm run android`: the same for an emulator, or a phone on USB.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ios:release`     | `expo run:ios --configuration Release --device` | `BUILD_NUMBER=263 npm run ios:release`: a release build, with no Metro, on a simulator or phone you pick (`npm run ios:release -- "iPhone 18 Pro Max"` names one). Without `BUILD_NUMBER` the app is build 0 (`version.json`). `BUILD_NUMBER` sets the number the app shows and checks; the native build number (`CFBundleVersion`) only changes on `npm run native:prebuild`. See [Release builds on a phone](#release-builds-on-a-phone).                                    |
| `android:release` | `expo run:android --variant release --device`   | `BUILD_NUMBER=263 npm run android:release`: the same for Android. Its `versionCode` also only changes on `npm run native:prebuild`, and Android won't install a lower `versionCode` over a higher one.                                                                                                                                                                                                                                                                         |
| `native:prebuild` | `expo prebuild`                                 | `npm run native:prebuild`: regenerates `ios/` and `android/` (git-ignored) from `app.config.ts` and its plugins, and installs the pods. `BUILD_NUMBER=263 npm run native:prebuild` also sets the native build numbers (`CFBundleVersion`, `versionCode`). After changing `APP_ENV`, the bundle ID or a native package, `npm run native:prebuild -- --clean` starts both folders afresh. It isn't called `prebuild` because npm would then run it before every `npm run build`. |

**Test**

| Script          | Runs                             | Typical use                                                                                                                                                                                            |
| --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `test`          | `jest`                           | `npm test`: the unit tests in `tests/unit/`, on the `web`, `ios` and `android` Jest projects. `npm test -- RatingDialog` runs the matching files; `npm test -- --selectProjects web` runs one project. |
| `test:coverage` | `jest --coverage`                | `npm run test:coverage`: the same, with a report in `coverage/`.                                                                                                                                       |
| `e2e:ios`       | `scripts/maestro-all.sh ios`     | `npm run e2e:ios`, or `npm run e2e:ios -- "iPhone Duo"`: every Maestro flow on a simulator. See [End-to-end (Maestro)](#end-to-end-maestro).                                                           |
| `e2e:android`   | `scripts/maestro-all.sh android` | `npm run e2e:android`, or `HG_ANDROID_AVD=Pixel_10_Pro_XL npm run e2e:android`: the same on an emulator.                                                                                               |

**Check and build**

| Script          | Runs                                                            | Typical use                                                                                                                                        |
| --------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types`         | `expo customize tsconfig.json`                                  | Run by `typecheck` and `lintcheck:app`; rarely on its own. Brings `tsconfig.json` up to date with Expo's.                                          |
| `typecheck`     | `types`, then `tsc -b`                                          | `npm run typecheck`: type errors only, once per platform (`tsconfig.web.json`, `tsconfig.ios.json`, `tsconfig.android.json`).                      |
| `lint`          | `eslint . --fix && prettier --write .`                          | `npm run lint`: fixes what ESLint can and formats everything. Before you commit.                                                                   |
| `lintcheck`     | `lintcheck:app`                                                 | `npm run lintcheck`: what CI checks, changing nothing.                                                                                             |
| `lintcheck:app` | `types`, then `eslint . --max-warnings 0 && prettier --check .` | The check itself: zero ESLint warnings, and every file formatted. Run through `lintcheck` or `build`.                                              |
| `build`         | `typecheck`, `lintcheck:app`, then `node scripts/build-web.js`  | `npm run build`: the deployed web build, into `dist/` (below).                                                                                     |
| `export:web`    | `expo export --platform web --clear`                            | `npm run export:web`: a static web bundle in `dist/`, using `.env`, without the checks.                                                            |
| `version:bump`  | `node scripts/bump-version.js`                                  | `npm run version:bump -- minor` (or `major`, `fix`, `build`; `build` without one): raises `version.json`. Every bump also raises the build number. |

`npm run build` is the deployed web build, the contract the Health Gateway WebClient publish relies on (its csproj runs `npm ci` then `npm run build` and ships `dist/`, as for the Vue ClientApp). It typechecks, lints the app with zero warnings, then exports `dist/` with `/configuration` from the hosting server and Snowplow on (its own environment can override either; `.env` cannot), and drops source maps and the native-only `.ttf` fonts.

`postinstall` runs `patch-package` after every `npm install` or `npm ci`, applying `patches/` to `node_modules`. `react-native-screens` is patched so Android tab labels of more than one word, such as "Health Records", wrap onto two lines instead of being cut off; single words keep the ellipsis, as Android would break them mid-word. Material's bar supports `labelMaxLines`, but neither react-native-screens nor expo-router exposes it, and the bar's fixed theme ignores ours. It is also patched so on iOS the title of a stack's first page with no back button (Home, Health Records, Services, Dependents, and the pages outside the tabs) is leading-aligned, as Android's top app bar shows it, instead of centred; pages with a back button (pushed pages, Security, Terms of Service) keep the centred title. iOS 27.2 and later use `UINavigationItem.titleAlignment`; earlier versions use the browser `UINavigationItem.style`, which also leading-aligns the title. Native-stack's `headerTitleAlign` is Android-only, and react-native-screens exposes neither property. The 27.2 path is only compiled with the iOS 27.2 SDK (Xcode 27.2); an older Xcode builds the fallback. After upgrading Expo or react-native-screens, check the patch still applies; if it doesn't, make the change again in `node_modules` and run `npx patch-package react-native-screens --exclude '^package\.json$|/\.cxx/|/build/'` (the exclusions keep native build output out of the patch).
