# Crew eval: what we found, and the directions we can take · 2026-11-29

A proposal for the team to discuss, building on Taylor's first run (`summary-2026-11-29.md`). The fixes in part 5 are
prototyped and measured with the crew eval, and all app tests pass (17 files). **Only this write-up is pushed: the code
changes aren't, and nothing has been deployed.**

1. In plain English
2. What the app does today when someone can't make it
3. Decision: how many people need to be free
4. Decision: should the eval test the AI version
5. The details: scores, fixes, what's still failing

## 1. In plain English

**The test was going easy on the app.** Part of the test checks whether a pick matches what someone asked for, like
"techno" or "gallery opening". The app had a bug: if it didn't recognize the words, it treated every event as a match.
The test used that same check, so it couldn't catch the problem. Graded fairly, the app's real score is 59%, not 74%.

**We tried fixes, and the score went up to 79%.** Nothing is live yet.
- Picks now match what people asked for. No more "techno" getting Emo Night.
- The app is honest about who can't come: "Not free then: Maya."
- It favors nights more people can make, instead of suggesting any night.
- Fewer people get left out: the second pick goes to whoever the first pick missed.
- Events with no price or no description show up lower, but still appear if nothing else fits.

**Two things to decide together:** how many people need to be free (part 3), and whether to test the AI version too
(part 4). There's also one small wording fix the team can approve on its own (end of part 2).

**Some problems code can't fix:** some requests have no matching events at all, the app asks for days and times
separately, and over half our events have no price listed (part 5).

**One rule throughout:** the app never moves, cancels or confirms a plan without the group or the planner. Picks are
suggestions, and the group still votes on them.

## 2. What the app does today when someone can't make it

**During a planning call**
- A night only counts as settled when **everyone** who answered can make it.
- When there's a split, Sidekick says it out loud **once** ("Maya said Sunday, Dev said Wednesday, so there's a
  split. Want me to find something that works for both?") and shows the two options as buttons so people can change
  their answer. If nobody changes, it doesn't bring it up again or offer a way out.
- In "sidelines" mode (Sidekick hanging back), it says nothing, so the group may not notice.
- If someone says "just show us", it suggests picks on any night, even ones some people can't make, and doesn't say
  who can't come.
- In big groups, one person's different schedule stops all suggestions. The Club (12 people) got nothing.

**After the call:** nothing. There's no "I can't make it" button, no notification to the rest of the group, and no
way to vote to move or cancel. Calls only live in memory and end when the app restarts, so the plan isn't kept in a
way that could handle someone dropping out.

**A wording fix to approve on its own.** "Find something that works for both" fits a vibe split (loud or quiet), but
not a night split: no event is on both Sunday and Wednesday, so it promises something the app can't do. Proposed line
for a night or time split: "Maya can do Sunday and Dev can do Wednesday, so no night works for everyone yet. Can
either of you do the other night?" Both personas' lines would change (`lib/sidekick/personas.js`, the `clash` lines);
vibe splits keep today's wording.

## 3. Decision: how many people need to be free

Whichever we choose, a pick that misses someone says so on the card ("Not free then: Maya").

**A. Everyone has to be free (today's rule).** Safest, but one person can block the whole group, and the Club got no
suggestions at all.

**B. Two-thirds of the group.** Suggests picks more often: a group of 3 still gets suggestions if 1 person is busy.
This is what the prototype uses.

**C. Three-quarters of the group.** Stricter: small groups still need everyone, and only bigger groups get the
exception. How many must be free before the app suggests picks:

| Group size | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|
| Two-thirds (B) | 2 | 3 | 4 | 4 | 5 | 6 | 7 | 8 |
| Three-quarters (C) | **3** | 3 | 4 | **5** | **6** | 6 | **8** | **9** |

B and C are one line in code (`const MAJORITY = 2 / 3;` or `3 / 4` in `lib/sidekick/plan.js`). On today's test crews
they give the same results, because every test crew is exactly 3 of 4 or 9 of 12 free:

| Rule | C1, C2 (3 of 4 free) | C3 (2 vs 2 split) | The Club (9 of 12) | Eval score |
|---|---|---|---|---|
| A. Everyone | holds off | holds off | nothing | 74/95 |
| B. Two-thirds | picks, labeled | holds off | picks, labeled | 91/115 |
| C. Three-quarters | picks, labeled | holds off | picks, labeled | 91/115 |

Taylor's run counted "held off" as a pass for C1 to C3; with B or C, C1 and C2 get labeled picks instead. A few test
crews where B and C differ (2 of 3 free, 4 of 6 free) would show the difference.

**D. Let the group decide.** No fixed number. When someone can't make it, the group gets three options: go ahead
without them, move to another night (the app suggests the next night that works for the most people), or cancel.
- **Talk first, then vote.** On a call, Sidekick raises it and steps back ("Maya can't do Friday. Talk it over, and
  tell me when you've decided"), and anyone can call the vote. After a call, the notification offers "Start a quick
  call" or a link to share to the group chat. Most votes wins; on a tie, the planner decides.
- **The person who can't come** can join the discussion and is told the outcome ("The crew moved it to Saturday. Can
  you make that?"). It never says why they can't come.
- **The vote closes 48 hours before a paid event** (or one with no price listed, 55% of our events) **and 24 hours
  before a free one,** so nobody loses ticket money on a last-minute change.
- **If nobody votes, the planner decides.** They're notified when the vote closes, choose in the app (so the plan
  updates), and can share the decision to the group chat with the message already written. If the planner hasn't
  decided 12 hours later, nothing changes: the app stops the reminders and tells the planner "No decision was made,
  so the plan hasn't changed."
- **Reminders:** the first one 6 hours after it comes up (quiet hours, 11pm to 9am by default, push it to the
  morning), at most one a day around 6pm and at most two, a "last call" 6 hours before the vote closes, and "decide
  now" when there's under 12 hours left. A simulation of events 1 to 14 days out found no reminder landing in quiet
  hours, after the event, or before the problem came up.

| When it comes up | Paid event (vote closes 48h before) | Free event (vote closes 24h before) |
|---|---|---|
| 2 weeks out | Next-morning nudge, 2 reminders, last call, vote closes | Same |
| 1 week out | Next-morning nudge, 1 reminder, last call, vote closes | Next-morning nudge, 2 reminders, last call, vote closes |
| 4 days out | Next-morning nudge, last call, vote closes | Next-morning nudge, 1 reminder, last call, vote closes |
| 3 days out | Last call, vote closes (the nudges would overlap) | Next-morning nudge, last call, vote closes |
| 2 days or less | "Decide now", then last call 3 hours later | 2 days: last call, vote closes. 1 day: "decide now" |

D is the most work to build. On a call it reuses the app's existing voting. After a call it needs the plan saved with
the crew, an "I can't make it" button, a voting screen and timed reminders. D can also sit on top of B or C: the
number decides when the app suggests picks, and the group votes when someone's left out. To check it works once
built: how many decisions happen before the vote closes, and how many paid plans change in the last 48 hours (the
goal is almost none).

**Open questions for D:** Does the person who can't come get a vote, or only a say? Is 48 hours right for tickets
that can't be refunded at all? Should "move it" only suggest nights at least 48 hours away? Should the planner get a
heads-up at the last call if nobody has voted yet?

## 4. Decision: should the eval test the AI version

The eval runs with AI off, so before the fixes the final two picks came from a keyword-overlap fallback, not the
engine and not what the live app uses. The prototype makes the no-AI path use the engine's own order. The AI version
is still untested: it needs an API key, costs a little per run, and gives slightly different answers each time (so it
would run several times and compare pass rates).

## 5. The details

### Scores

| Rule | First run (as reported) | Graded fairly | After fixes (rule B) |
|---|---|---|---|
| 1 Budget and trip | 9/15 | 9/15 | 11/19 |
| 2 Nobody left out | 7/15 | 0/15 | 13/19 |
| 3 Variety | 15/15 | 13/15 | 19/19 |
| 4 Complete event | 9/15 | 9/15 | 11/19 |
| 5 Honest reasons | 15/15 | 10/15 | 19/19 |
| 6 Real window | 15/20 | 15/20 | 18/20 |
| **Overall** | **70/95 (74%)** | **56/95 (59%)** | **91/115 (79%)** |

The total grows to 115 because more crews get labeled picks instead of none. With rule A instead, the same fixes
score 74/95 (78%), so most of the gain doesn't depend on the decision in part 3.

### Fixes, in priority order

| # | Problem | Type | Root cause | Fix prototyped |
|---|---|---|---|---|
| 1 | Picks named things people asked for when the event wasn't that ("techno" → Emo Night, "gallery opening" → Elf in Concert) | Wording | `want.relevance` returns 1 for a want with no known words: fine for a place a search returned, wrong for events | Events must show the want's own words (title or tags 0.9, description 0.75). Also makes "who it's for" honest |
| 2 | "Just show us" suggests nights people can't make, and doesn't say so | Wording + how it works | With no shared night, it searched every night, with no penalty | Each person who can't come costs a pick 12 points, so picks land on the most-available night; the card says "Not free then: Maya", and the voice agent is told too |
| 3 | One person blocks a 12-person plan | How it works | A night only counted when everyone could make it | Rule B or C (part 3); picks name who can't come |
| 4 | Someone gets nothing they'd enjoy | How it works | People who only typed a request were ignored when choosing pick two, and with no AI a keyword matcher replaced the engine's order | Those people count; pick two serves whoever pick one missed (if they can come); with no AI, the engine's order is used |
| 5 | Unpriced events reach budget crews | How it works (missing info) | Penalty of 4 points, less than a vibe match | 10 points: priced events that fit win; unpriced ones still fill in when nothing else does |
| 6 | Events with no description get picked | How it works (missing info) | No penalty | 6 points when the description is under 40 characters |

### What's still failing, and why

- **Nothing to pick (supply, not code).** No listing in the 3,528 says "warehouse party" (Suki) or "avant-garde
  performance" (Cyd), and the one outdoors or beach event isn't on the Club's night (Noor). With places (bars and
  venues from Google) turned on, the live app may cover some of these; the eval turns places off.
- **The app can't know "Friday late but not Friday evening" (design).** Night and time are asked separately, so Dev's
  "Wednesday evening or late, Friday late only" reads as Friday evening being fine (C1). Fixing it means asking times
  per night.
- **Unpriced or undescribed picks that are someone's only match.** "Comedy Bar: After Dark" is the one listing for
  Alex's bar night, with no price or description: a trade between leaving Alex out and showing a thin listing. The
  importer filling in prices and descriptions would fix it at the source (55% of listings have no price).

### How the eval changed

The judge now checks wants with its own word match instead of the engine's function (rules 2, 3 and 5), so it can't
pass whatever the engine picked. Rule 6 accepts a pick that names everyone who can't make it, and checks the names are
right. It's a literal check, so it may fail a fair synonym ("DJ night" for "DJ set"); the Connoisseurs grading sheet
is the human check on top.

### Files the prototype changes

- `lib/sidekick/plan.js`: event want matching, who can't make it, the majority rule, price and description weights,
  pick two.
- `lib/sidekick/rooms.js`: who can't come on each pick (card and voice agent); engine order when there's no AI; the
  want-first pick keeps the pick made for someone left out.
- `public/js/sidekick.js`: "Not free then: …" on the pick card.
- `evals/crews/crews-eval.js`: the judge's own want check; rule 6 accepts accurate "who can't come" labels.

The code changes and their eval output (`console-after-fixes.txt`) will be pushed once the team agrees on part 3.
