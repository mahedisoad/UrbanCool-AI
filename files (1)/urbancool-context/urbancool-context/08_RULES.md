# 08 RULES FOR THE AI AGENT

## Process
1. Read /docs first. Work on one phase of 06_TASKS.md at a time. Do not start the next phase.
2. If something in the docs is unclear or an API has changed, check the official documentation, choose the simplest option, and state your assumption. Ask me only if blocked.
3. After each task: run tests/build, fix errors, then give a short summary: files changed, how to run, what to test.
4. Keep changes minimal and focused. No unrelated refactors, no new dependencies unless needed (say why).
5. Commit-ready code at each step; suggest a commit message.

## Data honesty (highest priority)
- Never fabricate, estimate silently, or hardcode demo values as real data. Mock data only in tests and only inside test files.
- Every displayed measurement needs source, unit, timestamp, and type (measured | forecast_model | modeled | satellite_derived).
- If data is missing or stale, show "Not available" or "Stale", never a guess.
- Do not show oxygen or CO2 readings. Do not claim earthquake prediction. Do not promise exact cooling from trees.
- LLM output may only rephrase facts supplied by the rule engine. No new facts, no medical claims.
- Health advice text is general guidance, not medical advice.

## Free-only
- No paid services or APIs, no credit card features. Use only services in 05_TECH_STACK.md.
- Respect rate limits and usage policies (cache, timeouts, User-Agent header for OSM-related calls, keep map attribution).

## Code quality
- TypeScript strict on the frontend, type hints and pydantic models on the backend.
- Small functions and components, clear names, short comments for non-obvious math (NDVI, LST, heat index).
- All external calls: async, 10 s timeout, error handling, no unhandled exceptions to the client.
- Pure functions for rules and scoring so they are unit testable.
- Validate all inputs (lat/lon ranges, size_km max 4, prefs schema).
- Keep constants (thresholds, weights, colors) in one config file each side.

## Security and privacy
- No secrets in code or in frontend env. Use .env and platform secrets. .env is git-ignored. Provide .env.example.
- CORS only for the frontend origin. Cron endpoint requires X-Cron-Secret.
- Store only what push needs (token, rounded location, prefs). Provide delete-my-data.

## UI rules
- Follow 03_UI_SPEC.md. Mobile first. Handle loading, empty, error, stale for every data component.
- Accessibility: labels, contrast, color plus icon plus text.
- Plain, friendly English for user text.

## Testing
- Backend: pytest for rules, heat index, NDVI/LST math, scoring, cooldown logic, with mocked HTTP.
- Frontend: vitest for utility functions and key components where cheap.
- Never claim something works without running it.

## Do not
- Do not add features outside the docs (no camera, no accounts/passwords, no native app).
- Do not skip the honesty badges to save time.
- Do not leave TODO placeholders that look like working features.
