# PomodoroQuarium

PomodoroQuarium is a React Native app built with Expo and Supabase. Complete focus sessions to catch creatures, customize three aquariums, and focus with friends.

## Run the app

Use Node.js 22.18 or newer, npm, an Expo SDK 54-compatible development client, and a Supabase project with email/password sign-in enabled.

1. Run `npm ci`.
2. Apply [the migration](supabase/migrations/20261118000000_initial.sql) to a fresh Supabase project. Run it once in the SQL Editor, or link the project with the Supabase CLI and run `supabase db push`.
3. Copy `.env.example` to `.env` and fill in the project URL and publishable key from the Supabase dashboard.
4. Start an Android Virtual Device and run `npm run android`. On macOS with an iOS Simulator, run `npm run ios`. For compatible physical devices, run `npm start` and open the project in the appropriate Expo Go or development client.
5. Create an account, confirm the email if required, then sign in and choose a display name and username. Both devices must use the same Supabase project for social features. Use a reachable project URL on physical devices.

The **Developer previews** button on the sign-in screen opens Hello World and the style guide even without Supabase configuration. It is also available from the account menu after signing in.

## Verify the requirements

- **Native previews.** Open Hello World and the style guide on an Android emulator. Check the DM Sans and DM Serif Display fonts, palette, native icons, and SVG artwork.
- **Timer and gestures.** Set up a 5-minute focus session. Swipe up or right to cast and watch the bobber follow the gesture. Lock the phone or switch apps. On return, confirm the focus time froze and the elapsed time came out of the away allowance. Resume and finish. Drag left or down to reel in the common catch. Repeat with 25 minutes for an uncommon catch. Leaving past the away allowance ends the session without a catch.
- **Persistence.** Keep a catch and reload the app. Confirm the fish and session history are present. Drag a decoration in **Edit tank**, save, and reload to verify the layout. Catch rarity thresholds are 5, 25, 45, 90, and 180 minutes. The server creates one catch per completed timer, and exchanging a catch credits coins once.
- **Two devices.** Register two accounts, send a friend request by username, and accept it on the second device. Test aquarium, individual catch, and task-detail visibility. Plan a shared session or challenge, accept it, then join on both devices once the start time arrives. Open Friends while the timers run to see progress update over the next few seconds. In a challenge, the first participant to complete the timer wins. Both participants can finish and earn a catch.
- **Automated checks.** Run `npm run typecheck` and `npm test`. The latter runs wall-clock tests and applies the production migration to embedded PostgreSQL with simulated Supabase roles.

The timer pauses on React Native app-state transitions. The in-progress timer is stored on that device. Supabase stores account data, completed sessions, catches, layouts, and social progress. Event progress is published and refreshed every two seconds while the app is active and the relevant screen or session is open.
