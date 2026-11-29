# Sidequest: Violet Night 8, Art Direction and Design System

This is the reference for applying the Violet Night 8 look to the main Sidequest prototype. Part A covers what the brand should feel like and why. Part B is the system: tokens, type, spacing, shapes and components, with exact values. Part C is a checklist for whoever implements it, including Claude Code.

Source board: `sidequest-sample-2h-violet-night-8.png`. All values below were measured from that render. Where the render used an off-scale value (for example 14px padding or 22px corners), this document gives the corrected token, and Part C lists the mapping so nothing is guessed.

---

## Part A: Art direction

### A1. The idea
Sidequest helps a group of friends decide what to do tonight and then actually go. Violet Night borrows from the minutes just after sunset, when the plan is set and the night is about to start. A violet wash sits at the top of each screen like the last light in the sky, and fades out just past the title. Everything below is clean white (or deep plum in dark mode), so the event photos, the people and the one main action carry the screen.

### A2. Personality
- **Confident, not loud.** Bold display headlines, one clear action per area, and plenty of white space.
- **Social and warm.** Avatars, names and "who's in" sit close to every event. The app talks like a friend in the group chat: lowercase chat, short sentences, no corporate tone.
- **Modern, not trendy.** No glassmorphism, no neon, no rainbow gradients. Colour comes from the event photos.
- **Not clubby.** Light mode is the hero. Dark mode is a calm plum night, not a strobe-lit club.

### A3. How colour is used
| Colour | Job | Where it may appear |
|---|---|---|
| Ink and white (light) / plum and cream (dark) | Everything structural: text, cards, surfaces | Everywhere |
| Button violet | "Press this" | Filled buttons only: primary, Voted, FAB, mic, chevron buttons |
| Accent iris (light) / pale violet (dark) | "This is active or tappable text" | Active tab, links ("See all"), inline labels ("Sidequest:"), small accent numbers |
| Afterglow gradient (violet to pink) | Data and celebration, never controls | Timeline busy bars, the winner block on the Crew Blend podium |
| Top wash | Atmosphere | The top 40% of every screen, behind the title only |
| Event photography | The real colour of the app | Cards, thumbnails, detail headers |

Rules:
1. One filled-violet element per area. If two buttons sit together, one is filled and the other is the white (or plum) secondary.
2. Never use the gradient on a button, chip, tag or text.
3. Never show status by colour alone. Every status pairs an icon or word with its colour.

### A4. Imagery
- Real event photos, full colour, no filters. Crop to the subject (stage, food, crowd).
- One overlay is allowed on a photo: the Strong match tag (white pill, top left). Nothing else sits on photos.
- Placeholder art (soft lilac and pink blocks) is only for empty or loading states.

### A5. Voice for UI copy
- Short, specific, friendly. "I'm in", "Lock in #1", "Say hi at the venue".
- Use real names ("Maya, Kai and Leila are in"), not counts alone.
- Sentence case everywhere. No uppercase except a 12px eyebrow, and use eyebrows sparingly.

### A6. Do and don't
| Do | Don't |
|---|---|
| One filled button per area | Two filled violet buttons side by side |
| Gradient for data (bars, winner) | Gradient on buttons, text or backgrounds |
| White cards with a hairline and a soft violet-tinted shadow | Grey cards, heavy black shadows, thick borders |
| Pill buttons with a round nested chevron for "go forward" actions | Square buttons, or a chevron that's a different shape from its button |
| Body text at 16px | Sentences at 14px or smaller |
| Wash only behind the title area | Wash behind cards or photos |

---

## Part B: Design system

### B1. Colour tokens

#### Light mode
| Token | Value | Use | Contrast |
|---|---|---|---|
| `--bg` | `#FFFFFF` | Screen background | |
| `--surface` | `#FFFFFF` | Cards, sheets, secondary buttons, bubbles | |
| `--surface-2` | `#F3EFFA` | Tags, inactive chips, input wells | |
| `--text` | `#17121F` | Primary text, icons | 18.4:1 on bg |
| `--text-muted` | `#5E5670` | Meta lines, helper text | 6.9:1 on bg, 6.1:1 on surface-2 |
| `--line` | `#ECE9F2` | 1px card hairlines, dividers | Decorative |
| `--accent` | `#5A3FA0` | Active tab, links, inline accent text | 7.9:1 on bg |
| `--nav-inactive` | `#6F6982` | Inactive tab icon and label | 5.2:1 on bg |
| `--btn` | `#6B3FD9` | Filled buttons | 6.3:1 against bg (shape) |
| `--on-btn` | `#FFFFFF` | Text and icons on filled buttons | 6.3:1 |
| `--btn-nest` | `rgba(255,255,255,.20)` | Round chevron inside a primary button | |
| `--me-bubble` | `#6B3FD9` / text `#FFFFFF` | Your own chat bubble | 6.3:1 |
| `--match-strong` | bg `#ECE8F6` / text `#3E2F7A` | Strong match tag (on photos: white bg, same text) | 9.2:1 |
| `--match-close` | bg `#F8E6F0` / text `#7A2E5D` | Close match tag | 7.4:1 |
| `--grad` | `linear-gradient(135deg,#6B3FD9 0%,#A9479A 100%)` | Data only (see A3) | |
| `--wash` | `linear-gradient(180deg,#E6E0F2 0%,#EFEBF7 16%,#F8F6FC 30%,rgba(255,255,255,0) 40%)` | Screen top | Text on its strongest point 14.3:1 |

#### Dark mode
| Token | Value | Use | Contrast |
|---|---|---|---|
| `--bg` | `#100C17` | Screen background | |
| `--surface` | `#251D33` | Cards, secondary buttons, bubbles, fields | |
| `--surface-2` | `#2E2540` | Tags, inactive chips, thumbnail frames | |
| `--text` | `#F7F4FC` | Primary text | 17.8:1 on bg, 14.8:1 on surface |
| `--text-muted` | `#C3BBD3` | Meta, helper | 10.5:1 on bg, 8.7:1 on surface |
| `--line` | `#3A3050` | Dividers, field borders | |
| `--edge` | `rgba(255,255,255,.14)` | 1px card edge | |
| `--accent` | `#C7BBF0` | Active tab, links, inline accent text | 10.9:1 on bg, 9.1:1 on surface |
| `--nav-inactive` | `#A79FB8` | Inactive tabs | 7.6:1 |
| `--btn` | `#B596FF` | Filled buttons | 8.1:1 against bg (shape) |
| `--on-btn` | `#100C17` | Text and icons on filled buttons | 8.1:1 |
| `--btn-nest` | `rgba(16,12,23,.14)` | Round chevron inside a primary button | |
| `--me-bubble` | `#B596FF` / text `#100C17` | Your own chat bubble | 8.1:1 |
| `--match-strong` | bg `#2E2448` / text `#D2C2FF` | Strong match | 8.8:1 |
| `--match-close` | bg `#3A2234` / text `#F4BEDD` | Close match | 9.1:1 |
| `--grad` | `linear-gradient(135deg,#B596FF 0%,#F28DC8 100%)` | Data only | |
| `--wash` | `linear-gradient(180deg,#2C2246 0%,#211936 16%,#17111F 30%,rgba(16,12,23,0) 40%)` | Screen top | |

### B2. Typography

**Families**
- Display: **Bricolage Grotesque** (weights 600, 700, 800). Use it for screen titles, card titles and big numbers.
- UI and body: **DM Sans** (weights 400, 500, 600, 700). Use it for everything else.
- Load with `font-display: swap`. Fallback stack: `system-ui, sans-serif`.

**Scale** (size / line height / weight / letter spacing)

| Token | Font | Spec | Use |
|---|---|---|---|
| `display-xl` | Bricolage | 32 / 34 / 800 / -0.035em | Screen titles, including the event title on Quest detail ("What's the move, Kim?", "Late Set: Quartet Night") |
| `number-xl` | Bricolage | 40 / 40 / 700 / -0.02em | Countdown numbers ("2 days"), podium places |
| `title-lg` | Bricolage | 20 / 24 / 800 / -0.02em | Event and card titles |
| `title-md` | Bricolage | 18 / 24 / 700 / 0 | Nav bar title ("Crew Blend") and section headers ("Weekly Sidequests", "Same taste, same night") |
| `body` | DM Sans | **16 / 24 / 400** / 0 | All sentences: descriptions, "Why", chat, privacy notes |
| `body-strong` | DM Sans | 16 / 24 / 700 / 0 | Names, option titles, inline labels ("Sidequest:") |
| `button` | DM Sans | 16 / 20 / 700 / -0.01em | All button labels |
| `meta` | DM Sans | 14 / 20 / 400 / 0 | One-line metadata only: time, place, price, "Priya is typing…" |
| `label` | DM Sans | 14 / 20 / 600 / 0 | Filter chips, "See all" links, small section headers |
| `caption` | DM Sans | **12 / 16 / 700** / 0.01em | Tags, statuses, tab labels, thumbnail captions |
| `eyebrow` | DM Sans | 12 / 16 / 700 / 0.06em, uppercase | Rare section eyebrow (at most 1 per screen) |

Rules:
- Body copy is 16px. Any full sentence uses `body`, never `meta`.
- Nothing below 12px, including tab labels and tags.
- Headlines: maximum 2 lines. Card titles: maximum 2 lines, then truncate.
- Numbers in data (votes, prices, times) use tabular figures: `font-variant-numeric: tabular-nums`.

### B3. Spacing
A 4px base grid. Use only these values:

| Token | px | Typical use |
|---|---|---|
| `space-1` | 4 | Title to meta line; icon to tiny label; label to value |
| `space-2` | 8 | Icon to text; between tags/chips; avatar row gaps; nav title to screen title |
| `space-3` | 12 | Between related items in a card; button-to-button gap; section header to its content |
| `space-4` | 16 | Card padding; between cards; content to its action row |
| `space-5` | 20 | Screen side gutter |
| `space-6` | 24 | Between sections |
| `space-8` | 32 | Big separations (end of a screen above the tab bar) |
| `space-10` | 40 | Empty states only |

**Layout rules (390 × 844 frame)**
| Area | Value |
|---|---|
| Screen side gutter | 20 (content width 350) |
| Status bar | 50 tall |
| Nav row (back, title, action) | 44 tall, directly under the status bar |
| Nav row to screen title | 8 |
| Screen title to first content | 16 |
| Between sections | 24 |
| Section header row to its content | 12 |
| Card padding | 16 (compact list cards: 12 vertical, 16 horizontal) |
| Between stacked cards | 16 |
| List row | 12 top and bottom, 1px `--line` divider between rows |
| Content bottom padding | Tab screens: 148 (92 tab bar + 40 FAB rise + 16). Dock screens: dock height + 16. |
| Long screens | Content scrolls under the tab bar. Fade the last 56px of the scroll area (mask to transparent) so nothing sits sharply under the FAB. |

### B4. Shape
| Token | Radius | Use |
|---|---|---|
| `radius-pill` | 999px | All buttons, chips, tags, input fields, toggles |
| `radius-circle` | 50% | Avatars, icon buttons, FAB, nested chevrons |
| `radius-xl` | 24 | Cards, sheets, polls, event info card |
| `radius-lg` | 20 | Compact cards (timeline card), thumbnails, chat bubbles |
| `radius-md` | 16 | Media inside a card, nested panels, podium block tops (16 16 4 4) |
| `radius-sm` | 8 | Small inline badges, image placeholders inside thumbnails |
| `radius-bar` | 2 | Timeline bars |

Chat bubbles: 20 on all corners except the tail corner (6). That's bottom left for others and bottom right for you.

Nested shapes stay concentric: inner radius = outer radius minus padding. Example: a 20px thumbnail frame with 4px padding holds a 16px image.

### B5. Borders and elevation
| Token | Light | Dark |
|---|---|---|
| Card border | 1px `--line` `#ECE9F2` | 1px `--edge` `rgba(255,255,255,.14)` plus inset top highlight `inset 0 1px 0 rgba(255,255,255,.08)` |
| `elev-1` (resting: chips, icon buttons, secondary buttons, compact cards) | `0 1px 2px rgba(60,30,120,.06), 0 10px 24px -14px rgba(60,30,120,.22)` | `0 1px 2px rgba(0,0,0,.40), 0 12px 24px -14px rgba(0,0,0,.70)` |
| `elev-2` (raised: event cards, polls, sheets) | `0 2px 6px rgba(60,30,120,.06), 0 28px 50px -24px rgba(60,30,120,.38)` | `0 18px 36px -18px rgba(0,0,0,.90)` |
| `glow` (filled buttons only) | `0 14px 28px -14px rgba(107,63,217,.45)` | `0 14px 30px -12px rgba(107,63,217,.60)` |
| Secondary button in dark | 1px `rgba(255,255,255,.28)` border | |

Shadows are always tinted violet in light mode, never neutral black. Don't stack more than one shadow token on a single element.

### B6. Components

**Buttons** (all pill-shaped, label `button` 16/700)
| Variant | Height | Padding | Fill | Notes |
|---|---|---|---|---|
| Primary, large (screen dock) | 56 | left 20, right 6 | `--btn`, text `--on-btn`, `glow` | Ends with a 44 round nested chevron (`--btn-nest`) |
| Primary, medium (inside cards) | 44 | left 16, right 4 | same | Ends with a 36 round nested chevron |
| Primary, full-width text-only | 52 | 0 20 | same | Use when there's no forward action |
| Secondary | 44 or 56 (match its pair) | 0 16, icon gap 8 | `--surface`, text `--text`, `elev-1` | Light: inset 1px `--line`. Dark: 1px white 28%. |
| Vote / toggle | 44 | 0 16, icon gap 8 | Off: secondary. On: primary fill with check icon. | Label changes too ("Vote" becomes "Voted") |
| Icon button | 44 × 44 circle | | `--surface`, 1px `--line`, `elev-1` | 20px icon |
| FAB (Add event) | 60 circle, raised 40 above the tab bar | 4px ring in `--bg` | `--btn`, `glow` | 24px plus icon, 12px caption under |

- In a two-button row, the gap is 12. The secondary sits on the left and is sized to its content; the primary fills the rest.
- Pressed: scale 0.98 for 120ms. Focus: 2px `--accent` ring, 2px offset.
- Disabled: 40% opacity, no glow, label unchanged.

**Chips and tags**
| Element | Height | Padding | Type | Style |
|---|---|---|---|---|
| Filter chip | 40 | 0 16 | `label` 14/600 | Off: `--surface` plus `elev-1`. On: `--text` fill with `--bg` text. |
| Tag (Tonight, Seated) | 28 | 0 12 | `caption` 12/700 | `--surface-2` fill, no border |
| Match tag | 28 | 0 12 (left 8 with icon) | `caption` | Match colours; icon 14, gap 4. On photos: white fill and `0 2px 8px rgba(23,18,31,.18)` shadow. |
| Confidence tag (Sure / Guessing) | 28 | 0 12 | `caption` | Sure: match-strong colours. Guessing: match-close colours. |

Gap between chips or tags: 8.

**Cards**
| Card | Radius | Padding | Elevation | Internal spacing |
|---|---|---|---|---|
| Event info card (Discover) | 24 | 16 | `elev-2` | Title, then meta 4 below, then "who's going" row 8 below, then button row 16 below |
| Timeline card ("Your crew's Friday") | 20 | 12 16 | `elev-1` | Header row, then bars 8 below, then hour labels 4 below |
| Poll card (chat) | 24 | 16 | `elev-2` | Header, then options 12 below; options 2-up with a "vs" disc (32 circle, 12/800) |
| Ticket card | 24 | 0 (image bleeds left) | `elev-2` | Image left, details centre, countdown in `number-xl` right; 12 between columns |
| Taste list card | 24 | 0 16 | `elev-1` | Rows 12 top and bottom, dividers between rows |
| Same-taste card | 24 | 16 | `elev-2` | Avatars, then body 12 below, then button 16 below |

**Thumbnails and media**
| Element | Size | Style |
|---|---|---|
| Discover hero carousel (centre card) | 196 × 196 frame, 4 padding, 188 photo | `radius-lg` frame, `radius-md` photo, `elev-2`; side cards peek at 116 |
| Weekly Sidequests tiles | 64 × 64 | `radius-md`; title 14/700 below (8 gap), meta `caption` 12/400 under it (4 gap) |
| Poll option art | 88 × 88 | `radius-lg` |
| Ticket image | 96 × 104 inside a 112 frame (8 padding) | `radius-md` |
| Past-quest stamps | 3-column grid | 12px captions 4 below; 16 row gap |
| Event detail header | Full-bleed photo, 420 tall | Content sheet overlaps it by 24 with `radius-xl` top corners |

**Avatars**
| Size | Use |
|---|---|
| 44 | Profile button, "same taste" row (3px ring in `--accent` for "you") |
| 32 | Chat sender |
| 28 | Group stacks in headers (chat header, Crew Blend) |
| 24 | Inline stacks next to names; overlap by 8, with a 2px ring in the surface colour |

Avatar letters are DM Sans 700, about 40% of the diameter, but never below 12px.

**Tab bar**
- 92 tall including the home-indicator area. Five slots, 70 wide each. Icon 24, label `caption` 12/700, icon-to-label gap 4.
- Active tab: icon and label in `--accent`. No underline or pill.
- Inactive tabs: `--nav-inactive`, which stays readable (5.2:1 light, 7.6:1 dark).
- The FAB sits in the centre slot (see Buttons).

**Chat**
- Bubbles: `body` 16/24, padding 12 16, max width 260. Others: `--surface` with 1px `--line`. You: `--me-bubble`.
- Sender name: `caption` above the bubble, 4 gap. Between messages from different people: 12. Same person: 4.
- Composer: 92 tall, padding 12 16 top. Field 44 pill with `--surface` fill and 1px `--line`, placeholder in `--text-muted` at 16px. Attach (+) and mic are 44 icon buttons, with the mic filled `--btn`.

**Crew Blend podium**
- Three blocks: winner in the middle, filled with `--grad`, white text. Second and third are `--surface` with `elev-1`.
- Block tops use `radius-md` (16 16 4 4). Place number in `number-xl`, votes in `caption`.
- The ranked list below uses list rows with a 24 rank disc and a 24 avatar stack on the right.

**Top wash**
- Apply `--wash` as the first background layer of the screen container, scrolling with the content (`background-attachment: local`). It must end before the first card.

### B7. Motion
- Standard transition: 200ms, `cubic-bezier(.32,.72,0,1)`. Use 300ms for sheets and cards entering.
- Animate only `transform` and `opacity`.
- Press: scale 0.98. Vote change: the check icon scales in from 0.6 with the same curve.
- Respect `prefers-reduced-motion`: replace movement with a 120ms fade.

### B8. Accessibility
- Every text pair in this document passes WCAG AA, and most pass AAA (ratios in B1).
- Minimum tap target 44 × 44. Chips at 40 tall need 4 of extra hit area top and bottom.
- Minimum text 12px. Body 16px.
- Status is never shown by colour alone: match tags have an icon and a word; the active tab changes colour and has its label; votes show a check and the word "Voted".
- Decorative art and the wash are `aria-hidden`. Avatars carry the person's name as their accessible label.

---

## Part C: Implementation notes (for Claude Code)

### C1. Drop-in CSS variables
```css
:root, [data-theme="light"] {
  --bg:#FFFFFF; --surface:#FFFFFF; --surface-2:#F3EFFA;
  --text:#17121F; --text-muted:#5E5670; --line:#ECE9F2;
  --accent:#5A3FA0; --nav-inactive:#6F6982;
  --btn:#6B3FD9; --on-btn:#FFFFFF; --btn-nest:rgba(255,255,255,.20);
  --me-bubble:#6B3FD9; --on-me-bubble:#FFFFFF;
  --match-strong-bg:#ECE8F6; --match-strong-fg:#3E2F7A;
  --match-close-bg:#F8E6F0;  --match-close-fg:#7A2E5D;
  --grad:linear-gradient(135deg,#6B3FD9 0%,#A9479A 100%);
  --wash:linear-gradient(180deg,#E6E0F2 0%,#EFEBF7 16%,#F8F6FC 30%,rgba(255,255,255,0) 40%);
  --card-border:1px solid #ECE9F2;
  --elev-1:0 1px 2px rgba(60,30,120,.06),0 10px 24px -14px rgba(60,30,120,.22);
  --elev-2:0 2px 6px rgba(60,30,120,.06),0 28px 50px -24px rgba(60,30,120,.38);
  --glow:0 14px 28px -14px rgba(107,63,217,.45);
}
[data-theme="dark"] {
  --bg:#100C17; --surface:#251D33; --surface-2:#2E2540;
  --text:#F7F4FC; --text-muted:#C3BBD3; --line:#3A3050;
  --accent:#C7BBF0; --nav-inactive:#A79FB8;
  --btn:#B596FF; --on-btn:#100C17; --btn-nest:rgba(16,12,23,.14);
  --me-bubble:#B596FF; --on-me-bubble:#100C17;
  --match-strong-bg:#2E2448; --match-strong-fg:#D2C2FF;
  --match-close-bg:#3A2234;  --match-close-fg:#F4BEDD;
  --grad:linear-gradient(135deg,#B596FF 0%,#F28DC8 100%);
  --wash:linear-gradient(180deg,#2C2246 0%,#211936 16%,#17111F 30%,rgba(16,12,23,0) 40%);
  --card-border:1px solid rgba(255,255,255,.14);
  --elev-1:0 1px 2px rgba(0,0,0,.40),0 12px 24px -14px rgba(0,0,0,.70);
  --elev-2:inset 0 1px 0 rgba(255,255,255,.08),0 18px 36px -18px rgba(0,0,0,.90);
  --glow:0 14px 30px -12px rgba(107,63,217,.60);
}
:root {
  --font-display:'Bricolage Grotesque',system-ui,sans-serif;
  --font-body:'DM Sans',system-ui,sans-serif;
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px;
  --space-5:20px; --space-6:24px; --space-8:32px; --space-10:40px;
  --radius-sm:8px; --radius-md:16px; --radius-lg:20px; --radius-xl:24px; --radius-pill:999px;
  --ease:cubic-bezier(.32,.72,0,1);
}
```

### C2. Corrections from the sample render
The sample board was built iteratively, so a few values drifted off the system. Use the token on the right when you build.

| Seen in the sample | Use instead |
|---|---|
| Padding 5, 6 | 4 or 8 (`space-1`, `space-2`) |
| Padding or gap 10, 11 | 8 or 12 |
| Padding 14 | 16 (card padding) or 12 (compact rows) |
| Margin 18 | 16 or 24 |
| Radius 17, 18 | 16 |
| Radius 22 | 20 |
| Radius 26 | 24 |
| Button label 14/800 | 16/700 (`button`) |
| Primary chevron 34 on a 44 button, 5 inset | 36, 4 inset |
| Tab icon 22 | 24 |
| Sentences at 14px ("From your Friday chat…", list descriptions) | 16px `body`, or shorten to a one-line `meta` |
| Match tag on photo 31 tall | 28 |
| Discover hero frame 197, photo 187 | 196 frame, 188 photo (4 padding) |
| Weekly tiles 62, side peeks 117 | 64, 116 |

### C3. Build checklist
- [ ] Both themes come from the same variables. No hard-coded hex values in components.
- [ ] Only filled buttons use `--btn`. Links and active tabs use `--accent`.
- [ ] The gradient appears only on timeline bars and the podium winner.
- [ ] Every sentence is 16px; nothing anywhere is below 12px.
- [ ] Every spacing, padding and margin value comes from the spacing tokens.
- [ ] Every radius comes from the radius tokens; nested radii are concentric.
- [ ] All tap targets are at least 44 × 44.
- [ ] One filled button per area.
- [ ] The wash ends above the first card on every screen.
- [ ] Contrast checked in both themes against the ratios in B1.
- [ ] Copy is unchanged from the prototype unless a wording change has been approved.

### C4. Scope
Apply these tokens and component specs to the existing screens and copy. Don't redesign layouts, add features or change wording while applying the system. If a screen needs something this document doesn't cover, follow the nearest existing pattern and list it in a short "not covered" note so it can be decided later.
