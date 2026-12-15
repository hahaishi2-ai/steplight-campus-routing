# StepLight

Compare the quickest, step-free, and least-exposed route through a fictional campus. The application explains the route segment by segment, and lets you close links to see when a route changes or becomes unavailable.

Open `steplight.html` in a browser. No login, network connection, or installation is required. The map and trip times are synthetic. They do not represent a real campus or verify accessibility.

**Rebuild:** `python3 build.py`. **Routing tests:** `node test-model.cjs`. A Chromium interaction test is included separately; it requires Playwright and a compatible browser binary.

ChatGPT assisted with design, code, illustrations, and tests. The app does not run or connect to an AI model. No external datasets, bundled fonts, or third-party libraries are shipped.
