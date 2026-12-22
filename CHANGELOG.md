# Offline Mass Calculator

## 1.3.0

### Scientific calculations

The existing formula engine now has its own identifier, **imb-msp-formula 1.0.0**. No scientific algorithm changes. Comparisons against v1.2.1 covered eight formulas in both polarities, including 158 available ions. Summary, ion-list and Skyline CSVs and nominal isotope groups matched.

### Reference data

The atomic masses and isotope abundances remain **NIST-compositions-2026-11-05**, the electron mass remains **CODATA-2018**, and the 21 existing ion definitions now have the local snapshot ID **local-1**. No reference values changed.

### Interface and exports

- Aligned the header, numerical readout, controls and footer with Peptide Isotope Explorer. Grouped downloads and clipboard actions under Export results. Added UQ attribution and embedded the MIT notice alongside the font licences.
- Type a formula and press Enter. The selected ion and its m/z appear beside the neutral masses. Choose an ion to inspect its isotope pattern and compare an observed m/z.
- Switch compounds from the input column. The layout adapts to smaller screens and retains dark mode.
- Open Version details for scientific versions. Save Metadata JSON alongside your CSV to retain the calculation inputs, settings, results and warnings. Metadata now includes compound names and observed values. Review it before sharing.
- On phones, both XIC limits appear below each ion. Small nonzero mass errors retain their sign and significant digits when fixed decimal formatting would show zero.

### Known limitations

Natural-abundance previews are bounded and approximate. Agreement in mass alone cannot identify a compound. Metadata is a record for review and manual reproduction. Skyline target import remains experimental.
