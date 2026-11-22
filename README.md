# Swifty Protein

A React Native (Expo SDK 58) app to explore the 3D structure of protein ligands from the
[RCSB Protein Data Bank](https://www.rcsb.org/). Sign in with a password or biometrics, search
the ligand list, and inspect each ligand as an interactive ball-and-stick model.

## Running the app

Biometric login (Face ID) does **not** work in Expo Go, so use a development build:

```bash
pnpm install
npx expo run:ios       # or: npx expo run:android (device connected, or emulator)
# or build in the cloud: npx eas-cli@latest build --profile development
```

Test on a **real device**: simulators have no real biometrics and different GPU performance.

```bash
npx tsc --noEmit       # typecheck
npx expo lint          # lint
```

## Where each requirement lives

| Requirement | Implementation |
| --- | --- |
| Icon & launch screen | `assets/images/*` (generated molecule artwork), `expo-splash-screen` config in `app.json`, animated continuation in `src/components/launch-overlay.tsx` (visible ≥ 1.8 s) |
| Accounts, hashed passwords | `src/lib/auth/account-store.ts`, `src/lib/auth/password.ts` |
| Biometric login & error popups | `src/lib/auth/biometrics.ts`, `src/providers/auth-provider.tsx`, `src/app/login.tsx` |
| Login always shown on launch / return from background | `AppState` listener in `auth-provider.tsx` + `Stack.Protected` in `src/app/_layout.tsx` |
| Ligand list from `ligands.txt` + live search | `assets/data/ligands.txt`, `src/lib/ligands/ligand-catalog.ts`, `src/app/index.tsx` |
| Download & error handling | `src/lib/ligands/ligand-repository.ts`, `src/lib/ligands/ligand-error.ts` |
| `.cif` parsing | `src/lib/cif/cif-parser.ts` (generic CIF), `src/lib/ligands/parse-ligand.ts` (ligand model) |
| 3D view, CPK colours, gestures, atom tooltip, share | `src/components/molecule/*`, `src/lib/chem/elements.ts`, `src/app/ligand/[id].tsx` |

## Design decisions

**Navigation & locking.** The session lives only in memory. When the app goes to the
background, the session is dropped; `Stack.Protected` then removes every signed-in screen
and Expo Router shows `/login`. On iOS the app content is also hidden while the app is
inactive, so the app-switcher snapshot shows no data.

**Password storage.** Passwords are never stored. Each account stores a salted
PBKDF2-HMAC-SHA256 hash (random 16-byte salt, constant-time comparison) inside SecureStore,
which is the Keychain on iOS and Keystore-encrypted storage on Android, bound to the device.
The KDF runs in JavaScript (`@noble/hashes`), so the iteration count (20 000) is a
trade-off with sign-in speed; it is stored per account so it can be raised later. Unknown
usernames take the same time as wrong passwords, and repeated failures lock sign-in for a
growing delay.

**Biometrics.** Biometric sign-in is linked to one account, and only after a successful
password sign-in plus a biometric confirmation. Device-passcode fallback is disabled: the
alternative to biometrics is the app password. Every failure (cancel, mismatch, lockout,
not enrolled…) shows an alert explaining what happened.

**Parsing.** The CIF parser handles `loop_` tables, single key/value categories (single-atom
ions such as `ZN` are written that way), quoted names such as `"O5'"`, and `;` text fields.
Malformed input throws instead of rendering half a molecule. RCSB provides two coordinate
sets; for a few ligands (HEM, HEC, HEA, B12, AV2) the "ideal" set places some hydrogens about
10 Å from their atom. The parser scores both sets on coverage and bond-length plausibility
and keeps the better one. The parser was run on all 1 243 listed ligands: 1 242 load, and
`UNL` ("unknown ligand") has no atoms, which the app reports clearly.

**Rendering (three.js on expo-gl).**
- All atoms are drawn by one `InstancedMesh` and all bonds by another, so a frame is about two draw calls whatever the size of the molecule.
- Frames are rendered on demand only (gestures, animations), and GPU objects are disposed when the screen closes.
- Bonds are split in two halves coloured like their atoms. Double and triple bonds are drawn as parallel sticks.
- The camera never rotates; the molecule does (quaternion trackball, no gimbal lock). This keeps atom picking a simple projection with a touch tolerance.
- The first view uses the molecule's principal axes (PCA) so the longest axis follows the longest side of the screen, and the camera distance is computed so every atom fits the view.
- Sharing renders the view into an offscreen framebuffer and saves it as a PNG. This gives the same result on iOS and Android whatever the screen presentation timing.

**Offline.** Successfully parsed `.cif` files are cached in the app's document directory and
reused first, so previously opened ligands work without a network.

## Bonus features included

- Visualization modes: ball-and-stick, space-filling, sticks, wireframe.
- Hydrogen toggle and reset-view button.
- Atom highlighting: atoms of the same element as the selected one are highlighted.
- Dark mode.
- Offline cache, with an offline indicator in the list.
- Inertial rotation.

## AI usage

This project was built with the help of an AI coding assistant (Claude Code). It generated
the code and documentation, and checked them with the type checker, the linter, production
bundles for both platforms, and scripted tests (the parser on every listed ligand, network
error cases against RCSB, and screenshots of the renderer in a browser). Review the code and
make sure you can explain every decision above before your evaluation.
