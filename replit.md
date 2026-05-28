# quel.ai

A polished AI assistant mobile app built with Expo/React Native, featuring GPT-5.2 chat with streaming, photo translation, voice input, and a stunning dark space UI with electric-blue glow effects.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo SDK 54, Expo Router, React Native
- Auth: Clerk (`@clerk/expo` v3, Core v3 API)
- API: Express 5 on port 8080
- AI: OpenAI via Replit AI Integrations (gpt-5.2, gpt-4o-mini-transcribe)
- TTS: expo-speech (native iOS/Android voices)
- Voice input: expo-av for recording + OpenAI transcription
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/` — Expo React Native app
  - `app/(auth)/` — sign-in, sign-up, forgot-password screens
  - `app/(home)/` — main chat, translate, settings tabs
  - `context/ChatContext.tsx` — streaming chat state
  - `constants/colors.ts` — dark space theme (#060B18 bg, #5B8EFF primary)
- `artifacts/api-server/src/routes/ai.ts` — AI endpoints (chat SSE, translate, transcribe)

## Architecture decisions

- All AI calls go through the Express API server (keeps OpenAI keys secure)
- Streaming chat uses SSE over `expo/fetch` for cross-platform ReadableStream support
- Clerk proxy middleware routes `/.clerk/*` through the API server for mobile auth
- Dark theme defined as a single `palette` object (no separate light/dark since it's always dark)
- Voice input: expo-av record → API transcribe → fills chat input (chained with text model, not speech-to-speech)

## Product

- **AI Chat**: Deep research and Q&A with gpt-5.2, streaming responses, suggested prompts on empty state
- **Voice Mode**: Tap mic to record, auto-transcribes with OpenAI, tap speaker to read responses aloud
- **Photo Translate**: Pick/snap image, select target language (15 languages), AI extracts and translates all text
- **Auth**: Email/password sign up (with email verification), Google OAuth, forgot password
- **Profile**: View account info, app features, sign out

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `expo-av` is deprecated in SDK 54 — should be replaced with `expo-audio`/`expo-video` in a future update
- Clerk Core v3 password reset API not fully exposed in `SignInFutureResource` — forgot password screen is a placeholder
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=$CLERK_PUBLISHABLE_KEY` must be in the `dev` script (already set)
- AI routes require Bearer token in `Authorization` header (Clerk JWT)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
