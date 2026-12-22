# Offline Mass Calculator

Calculate neutral masses and ion m/z values from molecular formulas, inspect theoretical isotope patterns and compare observed peaks. Process one compound or a batch entirely in your browser. No internet connection is required after download.

Developed by the **Mass Spectrometry Platform**, Institute for Molecular Bioscience, The University of Queensland.

## Download and run

1. Open the [latest release](https://github.com/IMB-MSP/offline-mass-calculator/releases/latest) and expand **Assets** to see the downloads.
2. Click **offline-mass-calculator-app.zip**. Unzip it and open the extracted folder.
3. Double-click **offline-mass-calculator.html**. The calculator opens in your browser and works offline. No installation is needed.

If you already have the repository on your computer, open [the standalone HTML file](dist/offline-mass-calculator.html) in your browser.

## Enter compounds

- **Single formula:** Type a neutral formula such as `C8H10N4O2` and press Enter or click **Calculate**. The name is optional.
- **Paste batch:** Copy two columns from a spreadsheet (name first, formula second), choose **Paste batch** and paste the rows. You can include or omit the header row.
- **Import CSV:** Choose **Import CSV** and select a file from your computer. The first row must contain the headers `Name,Formula`. For example:

  ```csv
  Name,Formula
  Caffeine,C8H10N4O2
  Glucose,C6H12O6
  ```

For either batch option, each compound needs both a name and a formula. Review the preview, then append the valid rows to your list or replace the current list.

Choose positive or negative ion mode and select the ions of interest. Open **Export results** below the table to save a compound summary, ion list, metadata JSON, invalid rows or an experimental Skyline target CSV.

Formula input accepts element symbols and positive integer counts, with nested parentheses (for example, `C6H12O6` or `Ca(OH)2`). Enter neutral formulas only: charge, isotope notation, dot hydrates, and bracketed adducts are not formula syntax. A formula is limited to 500 characters, nesting depth 12, and 10,000 atoms. Batch input is limited to 2 MiB and 2,000 compounds.

Select an ion in the table or use **Selected ion** to inspect its pattern. Choose **Isotope pattern & observed m/z** to compare a measurement. The XIC columns give the lower and upper limits in m/z. For a batch, use the compound selector to reach any entry. The desktop list shows up to eight at a time.

## Keep a reproducible record

Entries and settings live in memory. Refreshing or closing the page removes entries; **Clear all** also removes them. Export data before closing if you need to keep it. Download **Metadata JSON** alongside the CSV before editing. It includes applied compound names, input and normalised formulas, neutral masses, adduct definitions, signed charges, ion results, extraction limits, calculation errors, warnings, observed m/z and the selected preview when open. Pending rows and rejected imports are excluded. Save the invalid-row report separately if needed. Review confidential information before sharing.

Keep the matching HTML. To repeat a calculation, re-enter the input formulas or import the same CSV in that version, restore polarity, ions and tolerance, then select the recorded compound and ion and enter any observed m/z. Compare the results with the JSON. There is no session import. Open **Version details** for software and reference identities.

 Display rounding does not reduce the full numeric precision in exports.

## Scientific notes and limitations

Atomic masses and isotope abundances come from a frozen snapshot of NIST Atomic Weights and Isotopic Compositions. The `2026-11-05` date is the date the source data were retrieved; it is not a new NIST evaluation. Monoisotopic mass uses the most abundant isotope of each element. Average mass uses NIST standard atomic weights, with interval-valued weights represented by their midpoint. Isotope patterns use a bounded natural-abundance convolution; previews are limited to 600 ion atoms and computational budgets. Some element compositions have no usable isotope distribution.

This is a composition calculator, not a structure validator, identification tool, or prediction of experimental ion abundance. Adducts and neutral-loss entries represent possible compositions, not observed ions. Average masses are not sample-specific isotope-weighted values, and the monoisotopic composition need not produce the most abundant peak. Experimental resolution, isotope broadening, retention time, and instrument response are not modelled.

For each ion, the calculator applies the multiplier, additions and losses, subtracts the signed charge times the CODATA 2018 electron mass, and divides by the absolute charge. Positive hydrogen uses the hydrogen atom minus one electron. The signed mass error is (observed − theoretical) / theoretical × 10⁶ ppm. Classification uses the unrounded inclusive limits with a 10⁻¹² m/z allowance.

The application is distributed under the [MIT License](LICENSE). Copyright (c) 2026 The University of Queensland. The original contributor notice is retained in the licence. Lora, DM Sans and DM Mono are bundled under the SIL Open Font License 1.1. See **Licences** in the footer. The reference sources are [NIST Atomic Weights and Isotopic Compositions](https://physics.nist.gov/PhysRefData/Compositions/) and [CODATA constants](https://physics.nist.gov/cuu/Constants/). Links are for reference only.

Skyline CSV export is experimental. It has not been verified by importing it into desktop Skyline. In Skyline, select the small-molecule interface and use **Edit → Insert → Transition List** (or the equivalent import in your version). Map the neutral formula, adduct, charge, and precursor m/z columns; import precursor-only targets and verify every target before use. UI labels can vary by Skyline version. Do not silently alter a formula if an adduct is rejected.

## Development and files

Run `npm run build` and `npm test` from the repository root with modern Node.js. There are no third-party package dependencies. The standalone HTML in `dist/` embeds scripts, styles, data, four font files and licence notices. The template `index.html` is build input. The fonts are unchanged from the IMB-MSP Hybrid design preview. See [OFL.txt](fonts/OFL.txt) and [LICENSE](LICENSE).

### Scientific release standard

Follow [AGENTS.md](AGENTS.md). The build reads the app version from package.json and assembles the authoritative manifest in [manifest.js](scripts/manifest.js). Engine versions describe the formula implementation. The NIST input text and effective values have separate SHA-256 digests. Effective snapshot digests use UTF-8 JSON.stringify in the order shown in the manifest builder. Review scientific changes before updating any digest or identifier. The original acquisition date for the electron constant and upstream history for local adducts are unverified.

Metadata schema 2 preserves all former fields, including the legacy string `engine` which historically held the **app** version. New consumers should read `manifest.engine.id`, `manifest.engine.version`, `manifest.appVersion` and `manifest.referenceData`. Unknown Git revisions and tags are null in development builds. Filter and sort choices do not change the exported dataset. JSON and CSV use unrounded JavaScript numeric values.

Run `npm run package` with Node.js and Python 3 to rebuild, test and verify the offline ZIP. Use the output path printed by the command in the ignored `release/v<version>/` folder. Changed candidates get a separate subfolder. Check the adjacent checksum with `shasum -a 256 -c offline-mass-calculator-app.zip.sha256` from that folder.

Before releasing, test the extracted file offline in Windows and a second browser. Check keyboard navigation, zoom, mobile widths, downloads, the version panel and network activity. Confirm the approved source commit, tag and artifact digest in the release notes. Publish only with approval. Retain previous releases and never reuse a tag. See [CHANGELOG.md](CHANGELOG.md).

### Browser review

After packaging, run `npm run test:browser` on a prepared test machine. Use `npm run test:visual` for a separate static layout review. See the [browser workflow](tests/browser/README.md) for development-only setup, Windows testing, screenshot locations and limits. Both commands verify the selected ZIP against its checksum and the built HTML before testing.
