# Shelter Nights

[Open Shelter Nights](https://coolcode.ca/shelternights/)

<!-- coolcode:guide -->
Choose Compare Dec 22, 2026. Toronto’s warming centre program file shows 83 occupied beds out of 143. The daily summary shows 83 occupied spaces out of 83. A centre can close to new guests while people stay for referrals. Neither count shows live availability. Compare winters using the program file and one temperature range.
<!-- /coolcode:guide -->

As of December 30, 2026, Toronto did not publish a site-by-site activation history or overnight overflow counts. The program rows alone cannot reproduce the summary capacity. [Compare 83 and 143 on December 22](https://coolcode.ca/field-notes/toronto-warming-centres-83/#missing-inputs).

## Data and interpretation

The [City of Toronto daily files](https://open.toronto.ca/dataset/daily-shelter-overnight-service-occupancy-capacity/) contain program records from 2021. The annual files store [overnight minimum, groups] for each day with [occupied, actual, programs] by unit, service, sector and model. Each group uses a single unit. At capacity means occupied is at least actual and actual is positive. These are snapshots. Availability and turnaways cannot be inferred. Only the program file feeds the calendar and season comparisons. Environment and Climate Change Canada station 6158359 supplies eight hourly readings at 21 through 04 LST. Missing values exclude a night only when filtering for temperature.

### Warming centre figures

Choose all sectors and all models for warming centres to see [Toronto’s daily summary](https://www.toronto.ca/city-government/data-research-maps/research-reports/housing-and-homelessness-research-and-reports/shelter-census/) alongside the program file. The City removes dates from this page as it rolls forward. Each saved edition keeps previously captured summary pairs and incorporates any newly published figures for those dates. A dash in the table or empty summary columns in the CSV mean missing or inapplicable data. The download keeps the original program columns, then adds citywide occupied spaces, citywide capacity, summary source and edition capture time in UTC.

Toronto Shelter and Support Services explained its method on December 29, 2026. Open Data reflects the bed database. When staff take beds out of service the database can lag. The summary counts zero capacity at an inactive centre, full site capacity at one admitting guests, and the number of guests remaining when admissions have ended and referrals are pending. It also adds overnight overflow guests to both occupancy and capacity. Areas without sleeping spaces are excluded from the program file. The two reports do not establish site status or the cause of any one discrepancy. Check the [City’s warming centre updates](https://www.toronto.ca/community-people/housing-shelter/homeless-help/toronto-warming-centres/) for current information.

[Inspect December 22](https://coolcode.ca/shelternights/#date=2026-12-22&season=2026&edition=1939aa21a78e1d4e35b3952e7750e6a8eda6c8f48b0c33a89afb771cc1b0ed58). The [first edition](web/data/archive/2026-12-24-1939aa21a78e1d4e.json) preserves the summary pair in summaryRows. The [three full program records](web/data/warming-centres-2026-12-22.csv) are a fixed excerpt of the [City CSV](https://ckan0.cf.opendata.inter.prod-toronto.ca/datastore/dump/42714176-4f05-44e6-b157-2b57f29b856a) retrieved December 30, 2026. To reproduce it, filter OCCUPANCY_DATE to 2026-12-22 and OVERNIGHT_SERVICE_TYPE to Warming Centre. Keep every field and normalize line endings to LF. Sum OCCUPIED_BEDS and CAPACITY_ACTUAL_BED separately. Future refreshes keep the excerpt as evidence for the worked example. The selected edition determines the interactive results.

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
