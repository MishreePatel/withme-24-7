# Running WithMe 24/7 locally

This is the Sprint 1 build: Welcome, Login, Sign Up, and Forgot Password
screens, wired together with navigation and Firebase Authentication.

## 1. Install dependencies

```bash
cd withme-24-7
npm install
```

## 2. Connect your Firebase project

1. Go to the [Firebase Console](https://console.firebase.google.com), create a project (or use an existing one).
2. In **Authentication -> Sign-in method**, enable **Email/Password**.
3. In **Project Settings -> General -> Your apps**, add a Web app and copy the config object.
4. Open `src/firebase/config.ts` and replace the placeholder values:

```ts
const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};
```

## 3. Run the app

```bash
npx expo start
```

Then press `a` for Android emulator, `i` for iOS simulator, or scan the QR
code with the Expo Go app on your phone.

## What's implemented (Sprint 1)

- **Welcome screen** – app intro, routes to Sign Up or Login.
- **Sign Up** – first name, last name, email, password, confirm password,
  validation, show/hide password, creates a Firebase account, routes to
  Login on success.
- **Login** – email, password, show/hide password, "remember me" checkbox,
  "forgot password" link, validation, signs in with Firebase.
- **Forgot Password** – email input, sends a Firebase password-reset email,
  confirmation state, back to Login.
- **Navigation** – React Navigation native stack: Welcome -> Login / Sign Up
  -> Forgot Password, with working back buttons on every screen except
  Welcome.

## Known TODOs for later sprints

- No home/dashboard screen yet — after login there's nowhere to land. Sprint
  2+ will add an authenticated stack with an `onAuthStateChanged` listener
  at the root to route signed-in users automatically.
- "Remember me" currently only toggles UI state; persistent session
  handling is already covered by Firebase's AsyncStorage persistence
  (`src/firebase/config.ts`), so this checkbox is a placeholder for a future
  "stay signed in on this device vs. not" distinction.
