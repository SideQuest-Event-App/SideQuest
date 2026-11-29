# Crew eval: prioritized fixes, prototyped · 2026-11-29

A proposal for the team to discuss, building on Taylor's first run (`summary-2026-11-29.md`). The fixes are
prototyped and measured with the crew eval, and all app tests pass (17 files). **Only this write-up is pushed: the code
changes aren't, and nothing has been deployed.** The details are further down.

## In plain English

**1. The test was going easy on the app.** Part of the test checks whether a pick matches what someone asked for, like
"techno" or "gallery opening". The app had a bug: if it didn't recognize the words, it treated every event as a match.
The test used that same check, so it couldn't catch the problem. Graded fairly, the app's real score is 59%, not 74%.

**2. We tried fixes, and the score went up to 79%.** Nothing is live yet.
- Picks now match what people asked for. No more "techno" getting Emo Night.
- The app is honest about who can't come: "Not free then: Maya."
- It favors nights more people can make, instead of picking any night.
- One person no longer blocks a big group: if most of the group can make a night, it goes ahead and names who can't.
- Fewer people get left out: the second pick goes to whoever the first pick missed.
- Events with no price or no description show up lower, but still appear if nothing else fits.

**3. Two things to decide together.**
- How much of the group needs to be free? There are four directions, from "everyone" (today's rule, where big groups
  often get nothing) to letting the group talk it over and vote. See "Possible directions" below.
- Should we test the AI version too? The test runs with AI off, so it isn't testing exactly what users see. Testing
  with AI costs a little each run.

**4. Some problems code can't fix.**
- Some requests have no matching events at all ("warehouse party", "avant-garde performance").
- The app asks for days and times separately, so it can't know someone is free "Friday late but not Friday evening".
  That would need a design change.
- Over half our events have no price listed. That's best fixed where we collect events.

## The details

## The short version

- **The first run's 70/95 was too generous.** The eval used the engine's own want check, which counted any want it had
  no words for ("techno", "gallery opening", "small theatre") as a full match for *every* event. Judged on its own,
  the same code scores **56/95 (59%)**.
- **With the fixes: 91/115 (79%).** The total grew because more crews now get picks (with honest labels) instead of none.
- **The same fixes with today's "everyone must be free" rule: 74/95 (78%).** So most of the gain doesn't depend
  on the one real decision the team needs to make (the majority rule, below).

| Rule | First run (as reported) | Honest baseline | After fixes |
|---|---|---|---|
| 1 Budget and trip | 9/15 | 9/15 | 11/19 |
| 2 Nobody left out | 7/15 | 0/15 | 13/19 |
| 3 Variety | 15/15 | 13/15 | 19/19 |
| 4 Complete event | 9/15 | 9/15 | 11/19 |
| 5 Honest reasons | 15/15 | 10/15 | 19/19 |
| 6 Real window | 15/20 | 15/20 | 18/20 |
| **Overall** | **70/95** | **56/95 (59%)** | **91/115 (79%)** |

## Priorities and fixes

| # | Problem, in plain words | Type | Root cause found | Fix prototyped |
|---|---|---|---|---|
| 1 | Picks named things people asked for when the event wasn't that ("techno" → Emo Night, "gallery opening" → Elf in Concert) | Wording | `want.relevance` returns 1 for a want with no known words; fine for a place a search returned, wrong for events | Events must show the want's own words (title/tags 0.9, description 0.75). Same fix makes "who it's for" honest |
| 2 | "Just show us" picks nights people can't make, and doesn't say so | Wording + how it works | Night/time with no shared option fell back to *every* night, with no penalty | Each person who can't come costs a pick 12 points, so picks land on the most-available night; the card says "Not free then: Maya", and the voice agent is told too |
| 3 | One person blocks a 12-person plan | How it works | Night/time only "known" when everyone can do it | A night/time wins when two-thirds can make it (`MAJORITY` in `plan.js`), and picks name who can't. **Team decision**, see below |
| 4 | Someone gets nothing they'd enjoy | How it works | Two bugs: people who only typed a want were ignored when choosing pick two, and with no AI a keyword matcher replaced the engine's order | Want-only people count; pick two serves whoever pick one missed (if they can come); with no AI, the engine's order is used |
| 5 | Unpriced events reach budget crews | How it works (missing info) | Penalty was 4 points, less than a vibe match | 10 points: priced events that fit win; unpriced ones still fill in when nothing else does |
| 6 | Events with no description get picked | How it works (missing info) | No penalty at all | 6 points under 40 characters |

## What the team needs to decide

1. **How much of the crew has to be free?** Measured on the Chaos crews and the Club:

   | Rule | C1, C2 (3 of 4 free) | C3 (2 vs 2 split) | The Club (9 of 12) | Overall |
   |---|---|---|---|---|
   | Everyone (today) | holds off | holds off | no picks | 74/95 |
   | Two-thirds (prototype) | picks, labeled | holds off | picks, labeled | 91/115 |
   | Three-quarters | picks, labeled | holds off | picks, labeled | 91/115 |
   | Half | picks, labeled | picks, labeled | picks, labeled | 96/120 |

   The prototype uses two-thirds: a real majority goes ahead and is honest about who's out, and an even split still
   surfaces the clash. Taylor's run counted "held off" as a pass for C1–C3; with this rule C1 and C2 go ahead instead.
   Two-thirds and three-quarters give the same results on today's crews, because every test crew is exactly 3 of 4 or
   9 of 12 free. They differ on other group sizes (see "Possible directions").
2. **Should the eval test the AI path?** The eval runs with AI off, so before this change the final two picks came from
   a keyword-overlap fallback, not the engine and not what the live app uses with a key. The prototype makes no-AI use
   the engine's order. The AI path (live app) is still untested: it would need an API key, costs a little per run, and
   gives slightly different answers each time (run it several times and compare pass rates).

## Possible directions for "how many people need to be free"

Whichever we choose, a pick that misses someone says so on the card ("Not free then: Maya").

**A. Everyone has to be free (today's rule).** Safest, but one person can block the whole group. The Club (12 people)
gets no picks at all.

**B. Two-thirds of the group.** Goes ahead more often. A group of 3 still gets a plan if 1 person is busy.

**C. Three-quarters of the group.** Stricter: small groups still need everyone, and only bigger groups get the
exception. How many must be free before the app goes ahead:

| Group size | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|
| Two-thirds | 2 | 3 | 4 | 4 | 5 | 6 | 7 | 8 |
| Three-quarters | **3** | 3 | 4 | **5** | **6** | 6 | **8** | **9** |

In code it's one line either way: `const MAJORITY = 2 / 3;` (or `3 / 4`) in `lib/sidekick/plan.js`. Today's test
crews can't tell the two apart; a few crews where they differ (2 of 3 free, 4 of 6 free) would show it.

**D. Let the group decide.** No fixed number. When someone can't make it, the group gets three options: go ahead
without them, move to another night (the app suggests the next night that works for the most people), or cancel.
**The app never decides for the group:** every change needs the group's vote or the planner.
- **Talk first, then vote.** On a call, Sidekick raises it and steps back ("Maya can't do Friday. Talk it over, and
  tell me when you've decided"), and anyone can call the vote. After a call, the notification offers "Start a quick
  call" or a link to share to the group chat. Most votes wins; on a tie, the planner decides.
- **The person who can't come** can join the discussion and gets told the outcome ("The crew moved it to Saturday.
  Can you make that?"). It never says why they can't come.
- **When the vote closes depends on money:** 48 hours before a paid event (or one with no price listed, 55% of our
  events), 24 hours before a free one, so nobody loses ticket money on a last-minute change.
- **If nobody votes, the planner decides.** When the vote closes with no votes, the planner is notified and makes the
  call: they choose go ahead, move or cancel in the app (so the plan updates), and "Share to group chat" sends the
  decision with the message already written. If the planner hasn't decided 12 hours later, nothing changes: the app
  doesn't move, cancel or confirm anything, stops the reminders, and tells the planner "No decision was made, so the
  plan hasn't changed."
- **Nudges:** the first one 6 hours after it comes up (quiet hours, 11pm to 9am by default, push it to the morning),
  at most one reminder a day around 6pm and at most two, a "last call" 6 hours before the vote closes, and "decide
  now" when there's under 12 hours left. A simulation of events 1 to 14 days out found no nudge landing in quiet
  hours, after the event, or before the problem came up.

| When it comes up | Paid event (vote closes 48h before) | Free event (vote closes 24h before) |
|---|---|---|
| 2 weeks out | Next-morning nudge, 2 reminders, last call, deadline | Same |
| 1 week out | Next-morning nudge, 1 reminder, last call, deadline | Next-morning nudge, 2 reminders, last call, deadline |
| 4 days out | Next-morning nudge, last call, deadline | Next-morning nudge, 1 reminder, last call, deadline |
| 3 days out | Last call, deadline (the nudges would overlap) | Next-morning nudge, last call, deadline |
| 2 days or less | "Decide now", then last call 3 hours later | 2 days: last call, deadline. 1 day: "decide now" |

D is the biggest to build. On a call it reuses the app's existing voting; after a call it needs the chosen plan saved
with the crew (calls only live in memory today), an "I can't make it" button, a voting screen and timed reminders.
D can also sit on top of B or C: the number decides when the app goes ahead on its own, and the group votes when
someone's left out. To check it works once built: how many decisions happen before the vote closes, and how many
paid plans change in the last 48 hours (the goal is almost none).

**Open questions for D:** Does the person who can't come get a vote, or only a say? Is 48 hours right for tickets
that can't be refunded at all? Should "move it" only suggest nights at least 48 hours away?

## What's still failing, and why

- **Nothing to pick (supply, not code).** No listing in the 3,528 says "warehouse party" (Suki) or "avant-garde
  performance" (Cyd), and the one outdoors/beach event isn't on the Club's night (Noor). With places (bars, venues from
  Google) turned on, the live app may cover some of these. The eval turns places off.
- **The app can't know "Friday late but not Friday evening" (data model).** Night and time are asked separately, so
  Dev's "Wednesday evening or late, Friday late only" reads as Friday evening being fine (C1). Fixing it means asking
  times per night: a design question, not a ranking tweak.
- **Unpriced or undescribed picks that are someone's only match.** "Comedy Bar: After Dark" is the one listing for
  Alex's bar night; it has no price or description. It's a trade between leaving Alex out and showing a thin listing.
  The importer filling in prices and descriptions would fix it at the source (55% of listings have no price).

## How the eval changed

The judge now checks wants with its own word match instead of the engine's function, for rules 2, 3 and 5, so it can't
pass whatever the engine picked. Rule 6 accepts a pick that names everyone who can't make it, and checks the names
are right. It's a literal check, so it may fail a fair synonym ("DJ night" for "DJ set"); the Connoisseurs grading
sheet is the human check on top.

## Files changed

- `lib/sidekick/plan.js`: event want matching, `cantMake`, the majority rule, price/description weights, pick two.
- `lib/sidekick/rooms.js`: who can't come on each pick (card and voice agent); engine order when there's no AI;
  the want-first pick keeps the pick made for someone left out.
- `public/js/sidekick.js`: "Not free then: …" on the pick card.
- `evals/crews/crews-eval.js`: the judge's own want check; rule 6 accepts accurate "who can't come" labels.

The code changes and their eval output (`console-after-fixes.txt`) will be pushed once the team agrees on the rule above.
