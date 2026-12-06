# OMNILIFE V27 — Hydration & Co-factor Planner

Version: 27.0.0  
Base: V26.0.0 deployment commit 3ba79f01021744f77c98052222543118477e0fe3

## Hydration
- User-configurable daily target (250–10,000 ml).
- Quick-add water logs at 250, 500 or 750 ml.
- Water is stored as a zero-calorie foodEntry with drinkType Water and unit ml.
- Hydration progress uses recorded entries only; no sensor values are inferred.

## Reminders
- User can enable/disable reminder schedule and configure three local times.
- Scheduler checks every 30 seconds while the Nutrition component is mounted.
- A local setting record deduplicates each date/time slot.
- If app is backgrounded, a system notification is attempted only if browser permission and the existing JARVIS notification preference are both enabled.
- Closed-app and OS-suspended delivery is not guaranteed.

## Co-factor prompts
- Creatine: consistent intake and normal hydration; no forced excess water.
- Electrolytes: contextual to heat, prolonged exercise and substantial sweat loss.
- Fat-soluble vitamins/oil-based products: meal containing dietary fat can support absorption.
- Medication/nutrient spacing: consult pharmacist/clinician for exact product and medication.

## Compatibility
- Reuses existing IndexedDB records and service-worker notifications.
- No schema migration; PWA shell cache advances to v33.
