# WithMe 24/7

**An AI-powered personal safety app with incident-triggered wellbeing aftercare.**

WithMe 24/7 is a mobile safety app built on a simple idea: safety apps shouldn't stop caring the moment an alert goes out. Most existing apps solve *half* the problem — family location tracking, emergency dispatch, or mental wellbeing — but none of them follow up with you after an incident actually happens. WithMe 24/7 does.

📺 **[Watch the demo video](https://youtu.be/HCI0wqdgAe0)**

 ## 🔗 Connect

   - 💼 LinkedIn: [Post about this series](https://lnkd.in/p/gj8CeNRc)

---

## The Problem

- **61.5M** U.S. adults experienced a mental illness in 2024 — only ~52% received treatment *(SAMHSA, 2025 National Survey on Drug Use and Health)*
- **32%** of women surveyed have felt unsafe with no way to reach anyone for help *(LogicMark national survey of U.S. women, 2025)*
- **26-point gap** between women (58%) and men (84%) who feel safe walking alone at night *(Gallup Global Safety Report, Nov. 2025)*

Two urgent needs — physical safety and wellbeing support — and no single product serves both.

## What Makes WithMe 24/7 Different

| | Life360 | Noonlight | Wysa | **WithMe 24/7** |
|---|:---:|:---:|:---:|:---:|
| Physical safety | ✅ | ✅ | ❌ | ✅ |
| Automatic detection | ✅ | ❌ | ❌ | ✅ |
| Multi-channel SOS | ❌ | ❌ | ❌ | ✅ |
| Pro emergency dispatch | ✅ | ✅ | ❌ | ❌ |
| Wellbeing awareness | ❌ | ❌ | ✅ | ✅ |
| **Post-incident aftercare** | ❌ | ❌ | ❌ | ✅ |
| Built for individual (not family) | ❌ | ✅ | ✅ | ✅ |
| No extra hardware needed | ✅ | ✅ | ✅ | ✅ |

WithMe 24/7 is the first of the four to treat the moment **after** a safety incident as part of the product — not the end of it.

## Core Features (MVP)

- **Walk Mode** — automatic incident detection while you're on the move
- **Trusted Circle** — multi-channel SOS to the people you choose
- **Wellbeing Aftercare** — a check-in that follows up after an incident resolves, not just before it

## Roadmap

- [x] Foundations — setup, architecture, wireframes
- [x] Core safety detection & SOS
- [ ] Contacts, notifications, polish
- [ ] Incident-triggered wellbeing check-ins
- [ ] Extended modes — Drive/Transit mode, gesture SOS, wake-phrase SOS, child-in-car check reminder

## Tech Stack

- **React Native (Expo)** — one codebase for iOS + Android
- **TypeScript** — type safety across the codebase
- **TensorFlow Lite** — on-device detection, keeps camera/voice data private
- **Firebase** — auth, database, and push in one managed service
- **Android Studio** — native Android builds and testing
- **Figma / Draw.io** — free, portable design and diagramming formats

## Status

🚧 Early development — follow along for updates.

## Sprint 1: Proposal and Initial Build

WithMe 24/7 is a personal safety app with incident-triggered wellbeing aftercare: automatic detection, multi-channel SOS, and post-incident check-ins.

**Sprint 1 delivered:** a login screen, welcome screen, database connections, an About Us screen, and a Welcome Back splash screen that stays on for 10 seconds before the About Us page.
**Tech stack:** React Native (Expo), TypeScript, Firebase, TensorFlow Lite, Android Studio

**Links**
- 📺 Sprint 1 video: https://youtu.be/0XEYzFIfla0
- 💼 LinkedIn post: https://lnkd.in/p/g4tKWF6C

## Sprint 2: Dashboard, Trusted Circle, and SOS Alert

WithMe 24/7 is an AI-powered personal safety application with incident-triggered wellbeing aftercare.

**Client feedback addressed (8 of 8)**

| # | Feedback | Status |
|---|---|---|
| 1 | Replace rust color theme | Addressed: deep teal and soft gold |
| 2 | Bigger icons; pages felt empty | Addressed |
| 3 | Post-login landing becomes a Dashboard | Addressed |
| 4 | About Us as an optional link on Welcome | Addressed |
| 5 | Remove timed Welcome Back screen | Addressed |
| 6 | Remember me with device passcode | Addressed |
| 7 | Reset Password page | Addressed |
| 8 | Same page names in app and diagrams | Addressed |

**Testing:** 12 manual test cases on an iPhone (Expo Go) against a live Firebase project. All passed.

**Links**
- 📺 Sprint 2 video: https://youtu.be/0cblgx2zO4Q
- 💼 LinkedIn post: https://lnkd.in/p/gu-6gn5Y

## Sprint 3: Security Rules, Wellbeing Features, and Kid-in-Car Reminder

WithMe 24/7 is an AI-powered personal safety application with incident-triggered wellbeing aftercare.

**Client feedback addressed (5 of 5)**

| # | Feedback | Status |
|---|---|---|
| 1 | Passwords at least 15 characters, with uppercase, lowercase, digit, and special character | Addressed |
| 2 | Logo the same size and centered on every page | Addressed |
| 3 | Three failed Log Ins lock the app for 5 minutes | Addressed |
| 4 | Show the attempt count after each failed Log In (1 of 3, 2 of 3) | Addressed |
| 5 | SOS countdown shows "seconds" under the number | Addressed |

**Features added:** Wellbeing Journal, Safety Tips, Aftercare Check-in, and Kid-in-Car Reminder (repeats every 1, 5, or 10 minutes until the child is out of the car).

**Testing:** 6 manual test cases on an iPhone (Expo Go) against a live Firebase project. All passed.

**Links**
- 📺 Sprint 3 video: https://youtu.be/QYgGJjvXCPg
- 💼 LinkedIn post: https://lnkd.in/p/gzaYhZdx

## Sprint 4: AI Chatbot and Schedule Reminders

WithMe 24/7 is an AI-powered personal safety application with incident-triggered wellbeing aftercare.

Sprint 4 adds an AI chatbot to WithMe 24/7 and responds to the client's Sprint 3 feedback. The chatbot is available from the Dashboard's AI button. It answers questions about the app, shows 911 and 988 right away when someone types an emergency, and sets weekly reminders from a photo of a child's pick-up and drop-off schedule. Those reminders open the Kid-in-Car Reminder page, where they can be viewed and deleted.

**Client feedback addressed (8 of 8)**

| # | Feedback | Status |
|---|---|---|
| 1 | Change font of Plan in HTA | Addressed |
| 2 | Change arrangement of boxes in HTA | Addressed |
| 3 | Change arrangement of boxes in FSM | Addressed |
| 4 | Add extend arrow from Remove Contact to Trusted Circle | Addressed |
| 5 | Add Developer: Update & Maintenance to Dashboard use case diagram | Addressed |
| 6 | Add arrow from database to Save Reminder and Save Entry in Dashboard use case diagram | Addressed |
| 7 | Add the word "diagram" next to Login Sequence on slides | Addressed |
| 8 | Remove back arrows from FSM and add one under the box | Addressed |

**Testing:** 6 manual test cases on an iPhone (Expo Go) against a live Firebase project. All passed.

**Links**
- 📺 Sprint 4 video: https://youtu.be/M1KiulIY4MA
- 💼 LinkedIn post: https://lnkd.in/p/gyNugRgY

Built by Mishree Patel
