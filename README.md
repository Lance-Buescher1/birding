# Birding

Birding companion built with React Native and Expo. It correlates real-time eBird data with weather, ecology, and AI-generated insights to help decide where to go, when to go, and why.

## Quick Start (Reproducible)

```bash
npm install
npx expo install --fix
cp .env.example .env
npx expo start
```

## Stack

- Expo managed React Native app (TypeScript)
- APIs: eBird, OpenWeatherMap, iNaturalist, Sunrise-Sunset, Gemini
- Local persistence with AsyncStorage
- CSV import/export with `csv-parse` and `json-2-csv`

## Modular Project Layout

The app is intentionally split across small feature modules instead of one large file:

- `src/features/discovery` - unseen/rare target filtering
- `src/features/reliability` - weighted BirdingScore engine
- `src/features/logging` - life-list import and eBird export flows
- `src/features/ethics` - sensitive-species safeguards
- `src/services/*` - API integrations
- `src/storage/*` - local cache and user data stores
- `src/background/*` - periodic fetch and chase alerts

## Environment Variables

Create `.env` from `.env.example` and set:

- `EBIRD_API_KEY`
- `GEMINI_API_KEY`
- `OPENWEATHER_API_KEY`

Never commit secrets.