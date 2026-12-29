# Design

## The idea

A polygraph draws what somebody would like to hide, with a pen on paper that keeps running. It is a good picture for this site, and a warning: [real polygraphs do not detect lies](https://en.wikipedia.org/wiki/Polygraph) reliably, and a certificate that looks scientific is easy to believe. So the site always says how often it is wrong, and what it cannot see.

- **The paper** is pale green with a fine grid, like the paper of old chart recorders.
- **The machine** is dark green enamel. Everything that you can turn is on it.
- **The pen** draws your record. It is red as long as luck is enough.

## Choices

| | |
| --- | --- |
| Colour | Paper `#e4eee6`, ink `#13241d`, enamel `#16382d`, brass `#e8c065` for what can be used, red `#c8201a` for luck |
| Type | Martian Grotesk, wide and heavy like the letters on a machine. Barlow for text |
| Numbers | "5 of 1,000" instead of "p = 0.005", because people understand counted cases better |
| Movement | The pen draws once. Not if you have asked your device for less movement |

There is no green for "good". A record that passes is black, because passing is not a promise.

## References

- The photo of [Leonarde Keeler at his polygraph](https://en.wikipedia.org/wiki/Polygraph) in the 1930s: a small box, and a long strip of paper that runs over the table.
- Chart recorders for weather and earthquakes, with their curved pens and printed grids.

## Accessible

Red is never the only sign: the verdict is always written as a sentence, and announced when it changes. Drawings have a description. All pages are tested with axe on desktop and phone sizes.
