# Shelter Nights

[Open Shelter Nights](https://coolcode.ca/shelternights/)

<!-- coolcode:guide -->
Select December 22, 2026 to compare 83 occupied warming spaces with two published capacity figures. Switch to family shelter rooms to see why beds and rooms need separate denominators. Choose a temperature band to compare equivalent nights across winters.
<!-- /coolcode:guide -->

## Data and interpretation

The [City of Toronto daily files](https://open.toronto.ca/dataset/daily-shelter-overnight-service-occupancy-capacity/) contain program records from 2021. The annual files store [overnight minimum, groups] for each day with [occupied, actual, programs] by unit, service, sector and model. Each group uses a single unit. At capacity means occupied is at least actual and actual is positive. These are snapshots. Availability and turnaways cannot be inferred. The city summary is independent evidence. Environment and Climate Change Canada station 6158359 supplies eight hourly readings at 21 through 04 LST. Missing values exclude a night only when filtering for temperature.

Selections run locally. Public selection links include an edition digest in the fragment. No login or personal details are needed. CoolCode's standard site metrics remain enabled. Source links open the publisher's site.

## Expand or customize

Adjust the first year or source URLs in settings.json. Check the overnight station and local standard time before changing station IDs. New sectors are detected from program rows. The collector always rechecks the current extract and reviews closed years on the tenth of each month or with --all. A new content-addressed compressed year is retained after a revision. Filenames use the first 16 hex digits of the digest. Open a file using gzip -dc web/data/years/FILENAME.json.gz. The app requires a browser with DecompressionStream support.

Install Python 3.12, curl and Node 24. From the repository root run the following commands. The offline build uses only the committed public data.

```sh
python3 -m pip install -r requirements.txt
python3 scripts/refresh.py
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Inspect the public data and screenshots. Commit configuration, code and web/data together to main. The Pages workflow tests and deploys dist. Exclude build products. The refresh workflow runs daily and also accepts manual dispatch. A change creates a normalized edition under web/data/archive. The index keeps the capture time and SHA-256 of each edition and a separate successful-check time. Unchanged checks leave earlier editions intact. Earlier observations in the first capture describe the history available from the publisher on that day.

For changes to scope, update tool.json, this guide and the [CoolCode registrations](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md).
