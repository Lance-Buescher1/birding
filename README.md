# Untitled

Birding companion built with React Native and Expo. Correlates real-time eBird data with weather, ecology, and AI-driven insights to help birders decide *where* to go, *when* to go, and *why* the birds are behaving the way they are.

## The Behavioral Toggle
Users can toggle between two logic engines:

1. **Discovery Mode (The Hunt):** Acts as a high-pass filter, hiding common birds and highlighting "Life Birds" (species you haven't seen) and "Mega-Rarities." Keeps birding *exciting*.
2. **Reliability Mode (The Best Bet):** Focuses on probability. It ranks local hotspots using a (WIP) "Birding Score" (0-100) based on recent activity, weather alignment, and ecological food sources. Soon to come *timing* related to sunrise, sunset, and tides

## The API Ecosystem
- **eBird API (v2.0):** The primary source for "Who and Where" (recent sightings, hotspots, notables).
- **OpenWeatherMap:** The "Influence" layer (wind direction for migration, barometric pressure).
- **iNaturalist API:** The "Ecological" layer (tracking local insect hatches and plant blooms).
- **Sunrise-Sunset API:** The "Timing" layer (calculating the Dawn Chorus and Golden Hour).
- **Google AI Studio (Gemini 1.5 Flash):** The "Informer." Ingests raw environmental and sighting data to generate a 2-sentence situational analysis for the user.

## Two-Way eBird Integration (Your Data)
Because the public eBird API does not expose personal account data, we use a localized two-way data sync:
- **Inbound (Life List):** Users download their personal "My Data" CSV from the eBird website and load it into the app. The app uses this to filter Discovery Mode.
- **Outbound (Field Logging):** Users can log sightings directly in the app. Using an `ebird-client` integration, the app compiles your logs into a strict **eBird Record Format CSV**. You can export this file from the app and easily--import it back into your eBird account online.

## ⚖️ Safety & Ethical Guardrails
- **No Obscuring:** We provide the exact coordinates/pins provided by eBird.
- **Sensitivity Warnings:** If a sighting matches the Audubon/eBird Sensitive Species list (e.g., nesting raptors or roosting owls etc.), the app forces an "Ethical Birding Popup" reminding the user to maintain distance and keep exact locations off social media.
- **Compliance:** This app is for personal, non-commercial use, fully adhering to Cornell Lab's API Terms of Use.