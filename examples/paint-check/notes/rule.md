# Departure board contrast threshold

The fictional station board uses 16 CSS px text at weight 400. For this fixture, require a ratio of at least 4.5 for each state. Compare before formatting. The result concerns only this numeric check.

{"id":"rule","minimum":4.5}

Use straight alpha over one flat, opaque sRGB backdrop. In this example, blend encoded channels before computing relative luminance. The samples land on exact 8-bit values. Linearize each normalized channel c using c/12.92 through 0.04045 and ((c+0.055)/1.055)^2.4 above that. Combine linear RGB with weights 0.2126, 0.7152 and 0.0722. Divide the lighter luminance plus 0.05 by the darker plus 0.05.

References
- [W3C, WCAG 2.2 contrast minimum and precision](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [Relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance) and [contrast ratio](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio)
- [W3C, simple alpha compositing](https://www.w3.org/TR/compositing-1/#simplealphacompositing)
