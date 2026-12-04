# Running WithMe 24/7 locally

WithMe 24/7 is an AI-enabled, cross-platform personal safety application built with
React Native, Expo and TypeScript. This is the Sprint 4 build. It was built and tested on an iPhone.

## 1. Install dependencies

```bash
cd withme-24-7-repo
npm install
```

## 2. Create your .env file

The keys are not stored in GitHub. Create a file named `.env` in the project folder
(it is listed in `.gitignore`, so it is never uploaded) with these lines:

**Firebase:** go to the [Firebase Console](https://console.firebase.google.com), create a
project, enable **Email/Password** in Authentication -> Sign-in method, then add a Web app
under Project Settings -> General -> Your apps and copy its values.

**Gemini:** create an API key in [Google AI Studio](https://aistudio.google.com) for the
AI-enabled helper. Without it, the rest of the app still works but the helper cannot answer.

## 3. Run the app

```bash
npx expo start
```

Scan the QR code with the Expo Go app on your iPhone. Expo Go does not fully support
notifications, so use a development build to test the Kid-in-Car reminders completely.

## What is implemented (Sprint 4)

- **Welcome, Create Account, Log In, Forgot Password and Reset Password**, with Firebase
  Authentication. The app locks for 5 minutes after 3 failed Log In attempts.
- **Remember me**, with Log In by device passcode on the next visit.
- **Dashboard** with the SOS button, the check-in reminder and quick actions.
- **Trusted Circle**: add and delete the people to alert.
- **SOS Alert**: a 5-second countdown, then a prepared message opens in Messages. The user must
  press send; the app does not send it by itself.
- **Check-in**: opens a prepared "I'm safe" message in Messages for the Trusted Circle.
- **Wellbeing Journal**: private entries with a mood, saved on the phone.
- **Safety Tips**: short guides in six topics.
- **Aftercare Check-in**: a follow-up after an SOS alert, with reminders at 30 minutes,
  24 hours and 3 days.
- **Kid-in-Car Reminder**: repeating reminders every 1, 5 or 10 minutes, and a list of
  scheduled reminders that can be deleted.
- **AI-enabled helper**: a chat that answers questions about the app and sets weekly reminders
  from a photograph of a pick-up and drop-off schedule. It uses the Gemini service.

## Limits

- No automatic detection of danger, no background sensing, and no Android testing.
- The SOS alert and the Check-in only prepare a message; the user sends it.
- The AI can misread handwriting, so the user checks the times before setting reminders.
- The Gemini key is bundled in the app build, so change it after the project review.