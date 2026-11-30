import recommended from "@projectwallace/stylelint-plugin/configs/recommended";
import type { Config } from "stylelint";

// Every rule of @projectwallace/stylelint-plugin is on, because the
// recommended preset includes all of them, and every violation is an error.
// The preset's thresholds are loose warnings; the values below are the
// measured ones for src/styles.css, so any growth fails the build. Lowering a
// number needs a CSS change that earns it; raising one needs a reason.
//
// The stylesheet is linted from source rather than from the build: the
// reusable QA workflow runs this check before `vp build`, and source CSS has
// no hashed names or minifier output, so the numbers are stable.
const config: Config = {
  plugins: recommended.plugins,
  reportDescriptionlessDisables: true,
  reportInvalidScopeDisables: true,
  reportNeedlessDisables: true,
  rules: {
    ...recommended.rules,

    // Size: raw counts of what the stylesheet contains.
    "projectwallace/max-file-size": 12_792,
    "projectwallace/max-lines-of-code": 483,
    "projectwallace/max-rules": 105,
    "projectwallace/max-atrules": 3,
    "projectwallace/max-selectors": 116,
    "projectwallace/max-declarations": 364,
    "projectwallace/max-comments": 16,
    "projectwallace/max-comment-size": 1113,
    // The page embeds no data URIs; 1 byte is the smallest value allowed.
    "projectwallace/max-embedded-content-size": 1,

    // Complexity. The average rules only accept whole numbers, so they sit at
    // the next integer above the measured 1.10, 3.47, and 1.68.
    "max-nesting-depth": 0,
    "selector-max-specificity": "0,3,0",
    "projectwallace/max-selector-complexity": 5,
    "projectwallace/max-selectors-per-rule": 4,
    "projectwallace/max-declarations-per-rule": 21,
    "projectwallace/max-average-selectors-per-rule": 2,
    "projectwallace/max-average-declarations-per-rule": 4,
    "projectwallace/max-average-selector-complexity": 2,
    "projectwallace/max-average-selector-specificity": [0, 1.2845, 0.138],
    "projectwallace/max-important-ratio": 0,
    "projectwallace/max-spacing-resets": 13,
    "projectwallace/min-selector-uniqueness-ratio": 0.8534,
    "projectwallace/min-declaration-uniqueness-ratio": 0.6373,

    // Design tokens: how many distinct values the design uses.
    "projectwallace/max-unique-colors": 23,
    "projectwallace/max-unique-color-formats": 4,
    "projectwallace/max-unique-custom-properties": 21,
    "projectwallace/max-unique-font-families": 3,
    "projectwallace/max-unique-font-sizes": 15,
    "projectwallace/max-unique-line-heights": 4,
    "projectwallace/max-unique-units": 9,
    "projectwallace/max-unique-z-indexes": 1,
    "projectwallace/max-unique-box-shadows": 4,
    "projectwallace/max-unique-text-shadows": 1,
    "projectwallace/max-unique-border-radiuses": 1,
    "projectwallace/max-unique-gradients": 1,
    "projectwallace/max-unique-durations": 1,
    "projectwallace/max-unique-animation-functions": 1,
    "projectwallace/max-unique-media-queries": 3,
    "projectwallace/max-unique-supports-queries": 0,
    "projectwallace/max-unique-keyframes": 0,
    "projectwallace/max-unique-layers": 0,
  },
};

export default config;
