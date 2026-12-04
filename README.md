# TaalAvontuur

An Afrikaans learning trail for beginner readers. Guest explorers can complete a three-word first-sound lesson. Signed-in families can choose springbok or meerkat and save a completion star for each explorer. The first lesson bundles Afrikaans word audio generated with eSpeak NG. The clips play on devices without an installed Afrikaans voice and are cached for offline use.

## Run locally

Use Node 22 or later. Copy .env.example to .env.local and enter the HomeClass Supabase project URL and its publishable key. Only use a browser-safe publishable key. Run npm ci and npm run dev. The guest lesson also works without credentials.

## Database

The migration in supabase/migrations is already applied to the shared HomeClass project. The two taalavontuur_ tables belong to this app. Parent authentication uses existing Supabase Auth email/password accounts. The project keeps learner data to an animal avatar, profile identifier, parent identifier and completed lessons. Guests practise without creating a database record. The app does not collect child names, email addresses or audio.

## Netlify

Import this repository on the existing Netlify plan. Use main, npm run build and out. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the site build environment before deploying. Guest-only deployments work without these variables. Never enter a Supabase secret or service-role key. Build-time variable changes require a rebuild.

The static export includes icons, a web manifest and a versioned service worker. It caches the public lesson after the first successful online visit. Family sign-in, profile loading and saving stars need a network connection. Parent sessions use tab-scoped session storage. To verify a release, complete the guest lesson, reload offline, sign in while online, complete it with one avatar, and switch to the other to check separate progress.

## Curriculum

Klanke → Eerste Woorde → My Wêreld → Klein Sinne → Kom Ons Praat → Stories → Gesprekke → Afrikaans Avonture.

This foundation ships the first Klanke lesson only. Upcoming work starts with recorded native-speaker sound models and reusable phonics, spelling and vocabulary activities. Later stages add mastery and rewards, speaking practice, optional AI conversation, parent reporting and curriculum editing.
