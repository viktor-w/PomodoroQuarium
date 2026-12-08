# PomodoroQuarium

PomodoroQuarium is a React Native app built with Expo with Supabase as a database.

## Run the app

Use Node.js 22.18 or newer, npm, an Expo SDK 54-compatible development client, and a Supabase project with email/password sign-in enabled.

1. Setup .env file with Supabase URL and key.
2. Run `npm ci`.
3. Start an Android Virtual Device and run `npm run android`. On macOS with an iOS Simulator, run `npm run ios`. To generate Xcode project to load onto iPhone, run `npx expo prebuild --platform ios`

The **Developer previews** button on the sign-in screen opens Hello World and the style guide even without Supabase configuration. It is also available from the account menu after signing in.

The timer pauses on React Native app-state transitions. The in-progress timer is stored on that device. Supabase stores account data, completed sessions, catches, layouts, and social progress. Event progress is published and refreshed every two seconds while the app is active and the relevant screen or session is open.

This project was developed with the help of OpenAI's Codex tool, using GPT-6.2 Sol.