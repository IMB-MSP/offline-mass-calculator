# Offline release checks

Run commands from the repository root. These tools are optional development dependencies. They stay outside the calculator and its ZIP. Use trusted local source and synthetic data only.

## 1. Select the artifact

Run `npm run package` on the build machine. It checks the scientific tests, creates a versioned ZIP, and records its relative path in ignored `release/current.txt`. The commands below verify the adjacent SHA-256, read only the calculator HTML from the ZIP and compare it byte for byte against dist. Use `npm run test:browser -- --verify-only` for just that step. Set the RELEASE_ZIP environment variable to choose a specific ZIP, including on a separate Windows machine with the same checkout, dist, ZIP and checksum. Run the tests on that machine without rebuilding the ZIP.

## 2. Live browser check

On a connected development machine, install Playwright once in the test folder. No testing library is required by the app itself.

```sh
npm install --prefix tests/browser --no-save playwright@1.62.1 jsdom@25.0.1
npm --prefix tests/browser exec -- playwright install chromium firefox
npm run test:browser
```

On Windows with Edge installed, run `npm run test:browser -- msedge firefox`. Use modern Node and Python 3 (python on Windows, python3 elsewhere). The browser contexts run offline with service workers blocked. The runner opens the extracted HTML from disk. It checks Enter, isotope inspection, matching, polarity, dark mode, invalid input, CSV import, examples, downloads and version details. Each requested browser must pass. Missing executables, console errors, unexpected requests and layout failures produce a nonzero exit. No server, Git operation or external upload is involved.

Inspect the PNGs and report.json for each browser under output/browser, grouped by app version and ZIP hash. Check XIC limits, peak labels, numeric alignment, input focus, readable text and selected rows. Confirm keyboard navigation and 200% zoom in an actual browser. Record the OS, browser versions and omissions. Test timings include automation overhead. Keep the last reviewed set with the release evidence.

## 3. Static visual review when live browsers are unavailable

With jsdom 25.0.1 and PySide6 6.7.2 available, run `npm run test:visual`. For a standalone setup use `npm install --prefix tests/browser --no-save jsdom@25.0.1` and install PySide6 in a separate Python environment. Installing only jsdom can remove an existing local Playwright package, so install both together if using both paths.

This exercises the packaged script in jsdom, removes scripts from the resulting fixtures and renders 12 views in offscreen Qt Chromium with JavaScript and file access disabled. Non-data requests are blocked. The images show static layout at widths from 320 to 1440 pixels. Inspect all images, including the narrowest screen, long names and dark mode. This is a fallback only. It cannot verify browser execution of the module, CSP enforcement, keyboard behaviour, native file selection or downloads. Keep the live browser check pending until it passes.
