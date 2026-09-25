# Nitaq — logo asset set

Built from the current `Nitaq.svg`. All files are vector, transparent unless the
filename says otherwise, and use `#544DA1` (purple) and `#D4E160` (lime).

---

## What was already right in this revision

- All three dots sit at y 625.1 — the `i` dot and both `ö` dots are on one line.
- The `a` and the `ö` bowl are now the same height (353.1), share a top edge
  (756.2) and a baseline (1109.3).
- Both round letters drop 5.8 units below the flat baseline of `n` and `i`.
  That is 1.7% of the x-height, inside the normal range for optical overshoot.

Nothing in the letterforms needed changing. Everything below is layout.

## What this build changed

**1. Stray red path — removed**
The source still carries a 5-unit dot at `(816, 807)` filled `#9e4d4e`, in
neither brand colour. It is a leftover Illustrator anchor. Invisible on screen,
but it separates as a fifth plate in print. Dropped from every file here — worth
deleting from your master so it stops travelling with the file.

**2. Wordmark and tagline put on one axis**
Wordmark centre sits at x 977.9, tagline centre at 959.8 — 18 units apart, which
is why the square tile had uneven left and right padding. Both blocks now share
an axis, with 3 units of optical allowance for the round terminal on the right.

**3. Tagline tracked out from 1535.6 to 1600.4 wide**
It was 65 units narrower than the wordmark above it. Each of the 22 glyphs was
repositioned so the line ends flush on both sides. Glyph widths are untouched —
this is letter-spacing, not a horizontal stretch. (The target moved from 1626 to
1600.4 in this revision because the `ö` is narrower now.)

**4. Gap opened from 58.7 to 99.9 units**
0.49x the tagline cap height in the source, 0.83x now — inside the normal range
for a tagline under a wordmark.

Every number above is measured from your file at build time. The script also
identifies each glyph by geometry rather than by position in the file, so it
survives the path reordering that happened between revisions.

---

## Which file to use where

### `primary/` — wordmark + tagline
Use wherever the logo has room: about pages, deck covers, letterhead, print,
email footers.

| File | Use on |
|---|---|
| `nitaq-primary-purple.svg` | white or light backgrounds |
| `nitaq-primary-lime.svg` | dark or purple backgrounds |
| `nitaq-primary-white.svg` | photos, purple, any dark surface |
| `nitaq-primary-black.svg` | single-colour print, stamps |
| `nitaq-primary-on-lime.svg` | when you need the lime tile itself |
| `nitaq-primary-on-purple.svg` | reversed tile |
| `nitaq-primary-on-dark.svg` | the site's dark sections |

### `wordmark/` — "nitaö" only
**This is the header lockup.** At roughly 3.3:1 it stays legible at 32–40px
tall, which the stacked version does not. Also use it for social banners and
video bumpers.

### `icon/` — the `ö` mark alone
Favicon, social avatars, WhatsApp Business, app icon, watermark. The `i` dot is
correctly excluded — the icon is the bowl plus its own two dots.

| File | Use for |
|---|---|
| `nitaq-favicon.svg` | favicon at 32px and up |
| `nitaq-favicon-16.svg` | 16px favicon — tighter crop so the mark survives |
| `nitaq-icon-on-purple.svg` | square avatar, lime on purple |
| `nitaq-icon-on-lime.svg` | square avatar, purple on lime |
| `nitaq-icon-purple/lime/white.svg` | transparent, for compositing |

---

## Clear space

Minimum clear space on all four sides is **one dot diameter** — 92 units at the
source scale, or 5.7% of the wordmark width. It is already baked into each
file's viewBox, so place them flush without adding margin. Tiled versions carry
1.5 dots. Nothing inside that margin: no text, no rule, no image edge.

## Minimum sizes

| Asset | Screen | Print |
|---|---|---|
| Primary lockup | 160px wide | 40mm |
| Wordmark | 90px wide | 25mm |
| Icon | 24px | 8mm |

Below 160px the tagline stops being readable. Use the wordmark rather than
shrinking the primary lockup past that point.

## Colour rules

- Lime on white is **1.42:1**. Never put the lime logo, or lime text, on white.
- Purple on white is 7.11:1, purple on lime is 4.99:1. Both fine.
- Lime on `#0E0E14` is 13.5:1 — the strongest pairing in the system.
- Purple on dark is 2.71:1 and fails. Use the lime or white version there.

## Known limit

At 16px the two dots above the `ö` start merging. `nitaq-favicon-16.svg` crops
tighter to buy back pixels, but the dots stay the weak point at that size. The
real fix is a hand-drawn 16px variant with the dots further apart.

## Still needed

An Arabic wordmark (نطاق) in a geometric face matching these letterforms, plus
the same three lockups for RTL — mark to the right of the name, not the left.
That is a type decision, not a file conversion.
