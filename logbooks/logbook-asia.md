# Asia's Logbook
 
**Rubric**
 
- **Reading → decision:** Each reading tied to a real team decision with insight
- **What I did:** Honest, specific account of your own role and growth
- **Systemic reflection:** Reasons about socio-technical and macro-economic implications of the project
- **An honest doubt:** Candid about uncertainty, mistakes, disagreement
- **AI use (disclose):** AI use for research or thinking is allowed and must be disclosed per entry.


> [!IMPORTANT]
> **Draft in progress (Dec 2).** Weeks 4–12 are scaffolds in Format D. Every spot I still need to write or confirm is marked with **✏️** and sits in an orange **WARNING** box or a **✏️ [bracket]**.
> Search this file for `✏️` to jump between them. Before submitting: no ✏️ or [brackets] left.
>
> **Legend:** ✏️ **WRITE** = my own words go here · ✏️ **[confirm]** = likely true, check before submitting · ✓ = checked against the repo, my notes or my chats.
> **Format for each entry:** Decision this week → Thread (last week's doubt → what happened) → Evidence table → Reading → decision → What I did → Systemic reflection → An honest doubt → AI use.


---
 
## Week 1 – Sept 10

> [!WARNING]
> ✏️ **FIX before submitting:** (1) replace the bracketed "[Set up my paid AI tier…]" in *What I did* with something specific: what I pitched in the idea storm and why event discovery won; (2) add a **Thread** line and a small **Evidence** table like Weeks 4–12.
 
### Reading → decision
 
Cagan's *Inspired* (Part III) gave me the two lines I kept returning to: "fall in love with the problem, not the solution," and focus on one target market or persona at a time. 

The Google PAIR guidebook added an AI-specific filter. Don't ask "can we use AI to ___?"; ask "how might we solve ___, and can AI solve it in a unique way?" PAIR lists **personalization, meaning recommending different content to different users**, as a place where AI is better. That is a big reason the event-discovery idea survived our team's brainstorm and the other concepts didn't. 

Recommending events is a real ranking problem that gets better the more the system learns about someone, not just AI bolted onto a static list. PAIR's automate-vs-augment table also shaped an early principle for me: the app should *suggest* where to go, but the person (and their friends) should decide. Choosing how to spend a night out is exactly the kind of thing people enjoy doing and want to own.
 
### What I did
 
[Set up my paid AI tier, GitHub account and access to the team repo.] In the team idea storm each member pitched their own ideas and we eventually converged on an app for finding local Toronto events.
 
### Systemic reflection
 
The lecture's point that "an AI product is always a 2.0–4.0 object wearing 1.0 clothing" changed how I saw our idea. On the surface, an event app is a feed and some filters. Underneath, it sits in a system of venues, promoters, ticketing companies, city nightlife rules and people's budgets. Whatever we rank at the top gets more foot traffic, so a recommendation engine is also quietly deciding which small venues and hosts get seen. That makes "what counts as a good recommendation" a question about fairness and local economies, not only about UX.

This inspired the idea of a clear tagging system for recommendations - show the sources/decision making factors clearly by highlighting recommendations based on: Friend's interests/likes, Your previous events, Ratings from (SOURCE PLATFORM - i.e Google, Reddit, etc.), and others.
 
### An honest doubt
 
I'm used to designing inside a large organization, where research, strategy and build are separate phases with separate owners. Building something before we've validated the problem feels backwards to me. I'm also worried event discovery is a crowded space, and "another events app" might be the least interesting thing we could build.
 
### AI use (disclose)
 
I used CLAUDE to brainstorm candidate concepts and to explain the stack diagram from the lecture (build time → ship time → run time) in plain terms. We also used it for enhancing and iterating on other ideas while we did our individual brainstorms (i.e how can this be enhanced or what are the weakpoints of this idea, etc.)
 
---
 
## Week 2 – Sept 17

> [!WARNING]
> ✏️ **FIX before submitting:** (1) *What I did* says "I helped our team fill in…", the rubric's "Developing" wording. Rewrite as e.g. "I wrote the problem statement and the first solution, and argued for attendance over saves using the vanity-metric test"; (2) check the AI line: "N/A" only if it's true.
 
### Reading → decision
 
Three readings shaped our strategy work this week:
 
- **North Star Playbook:** the idea that a North Star is "a hypothesis, not a scoreboard" gave us permission to draft a metric in class without getting it perfect.
- **Vanity metrics:** the Playbook's vanity-metric test ("if this number doubled overnight, would something good have happened?") made me push against the idea of counting downloads/saves and instead shifting towards event attendance/match rate and inter-user event conversion (i.e how often are people sharing events on the platform to their friends and having those friends also attend those events.
- **Dunford's Positioning Canvas:** listing our *true* competitive alternatives shaped the problem statement. For most people that isn't another app; it's the status quo of checking Instagram, Google and several hubs. That gave us the framing we used: EDMtrain is too niche, and Google is too broad and forces people to search several hubs.
- **Verbeek:** his question "is a human better off, or just more engaged?" became my test for our metric. An events app shouldn't reward people for scrolling; it should reward them for actually going out.


### What I did

I helped our team fill in the North Star template in studio and describing some aspects of our product vision and CX experience.. I wrote down our problem statement and the first version of the solution: an app that shows events in your area filtered by your interests.
 
### Systemic reflection
 
The guest lecture's "Growth = Acquisition × Retention × Monetization" made me realize events are a low-frequency, seasonal behaviour. People might go out once or twice a week at most. Retention can't come from daily habit the way Duolingo's streaks do, so the product needs a reason to come back that doesn't turn into notification spam. The monetization point about AI costs also stuck with me. Every personalized ranking costs tokens, so our most engaged users could be our least profitable, especially if attendees won't pay.
 
### An honest doubt

If our first North Star draft was close to "events saved," I now think it fails the vanity test. Saving an event says nothing about whether someone went or had a good time. I'm also unsure about positioning. Dunford says to earn the category bottom-up, but we keep describing ourselves by comparison to other apps before we know what we uniquely do.
 
### AI use (disclose)
N/A
 
---
 
## Week 3 – Sept 24

> [!WARNING]
> ✏️ **FIX before submitting:** (1) *Systemic reflection* is still TBD (see below); (2) resolve the "[Confirm: I spot-checked key figures…]" note in *AI use*: keep it if true, or say what I didn't check. **Thread to start here:** "Crew Blend isn't interview-backed yet" (closed in Weeks 11–12).
 
### Reading → decision
 
- **Torres's opportunity solution tree:** her "opportunity vs. solution" test changed how I see our concept. "An app to find events" is a solution in disguise; there's more than one way to address the need underneath it. Asking *why* people struggle to go out surfaced better opportunities: "I hear about things the day after," "my friends can't agree, so the plan dies in the group chat," and, on the other side, "I don't know what people want before I book it." We have only just started interviewing, though (see my doubt below), so these are still hypotheses.

That reframing led to our biggest decision this week: we narrowed from "a better events feed" to two differentiating features.
    - **Crew Blend** combines a friend group's tastes to find the event everyone will like.
    - **Demand Signals** let attendees say "I'd go if…" so hosts can see demand before they book.

- **Dorst:** his idea that designers first hunt for the **central paradox** helped explain *why* this was a better frame. Attendees don't know what's worth going to, and hosts don't know what people want. Both sides are guessing about each other. Framing the product as two-sided, with attendees *and* hosts as users, is what Dorst calls frame creation: a new standpoint that made solutions visible that weren't there when we only thought about attendees.

  
### What I did
 
This was my heaviest week so far. I:
 
- **Figma deck:** drafted a product overview and a competitor analysis of Fever, DICE and Eventbrite, and built them into a 17-slide Figma deck using each competitor's logo only, with links to their sites. I later added Motivez, a Toronto group-planning app, to the analysis.
- **Product decisions:** proposed the name options. I also added an AI avatar that learns from interests, past events attended and friends' events, and made onboarding capture past events so recommendations aren't blank on day one.
- **Event day hub:** added support for the night itself: venue maps, entrances, attendee chats and transit.
- **Pushed back on my own work:** after reviewing the proposal, I said it "doesn't seem any different from other apps." That led to choosing Crew Blend and Demand Signals and adding hosts as a second user group.
- **North Star:** revised it three times in one week. It went from group attendances plus recommendation hit rate, to a version covering both solo and group attendees *and* hosts: "Connect every Torontonian, solo or with their crew, to events they'll love, and help hosts create the events Toronto wants."
- **Repo:** wrote the repo README (team, meeting times, structure) and started a `research/` folder with a sourced industry analysis and competitor analysis.


### Systemic reflection

> [!WARNING]
> ✏️ **WRITE (currently TBD):** adding hosts made SideQuest a two-sided market. Demand Signals turns attendees' wishes into data hosts would pay for, so attendees become the product as well as the customer. If hosts pay, does Crew Blend stay neutral? (Sets up the Weeks 10–12 thread on selling aggregated data vs. "none of your data is stored.")


### An honest doubt
 
I have two:
 
- **Crew Blend isn't interview-backed yet.** The Week 3 rule is "no quote, no branch," and I have to admit Crew Blend came out of a brainstorming session with AI, not from a participant's words. It *feels* right, and there's outside evidence that "can't convince my friends" keeps people home. But until one of our own interviewees says it, it belongs on the tree as an **assumption**, not an opportunity.
- **I got attached to a tagline too early.** I asked for "the Spotify for local events" before checking the market, and the research then showed Spotify already runs a *Concerts Near You* playlist and a local events feed. We have to retire that line publicly.
I'm also not sure hosts will pay for Demand Signals. Until we interview a few promoters or venue managers, "hosts pay" is our business model's biggest untested bet.
 
### AI use (disclose)
 
I used Claude (Cowork) heavily this week:
 
- **Research:** web research on competitors and the industry, with every finding linked to a source I could check.
- **Build:** building the Figma deck through the Figma connector, and drafting the product overview, proposal doc, README and research files.
- **Ideas:** generating options for names, North Star metrics and differentiating features.
The decisions were mine and the team's: choosing Crew Blend and Demand Signals, adding hosts as a user group, and the final North Star wording. I pushed back when the AI output felt generic. [Confirm: I spot-checked key figures against the linked sources before putting them in the repo.] I still need to trace Crew Blend to real interview quotes.

---

## Week 4 – Oct 1 – Socio-technical systems & the boundaries of human control

> **Decision this week:** merge my wireframe with Taylor's Sketch 0 into Sketch 1, and give everyone's Claude the same shared skills.
> **Thread:** Week 3 I worried Crew Blend came from an AI brainstorm, not interviews. This week Taylor raised the same worry about my wireframe.

| Evidence | Link | Whose |
|---|---|---|
| Map view with location, social and interest filters | Commit, Oct 1 (old repo `taylorfergusson/INF2573-team3`, `SideQuest Proposal/`) ✓ | Mine |
| "Ink — Violet hour" style direction | `VisualDesignGuide-Proposals.md`, Oct 1 ✓ | Mine |
| Shared Claude Code skills | PR #1 (old repo), Oct 3 ✓ | Mine |
| Sketch 1 (Sketch 0 + my wireframe + real events from 7 sources) | [`sketch-1/`](../sketch-1), Oct 5 ✓ | Taylor |
| Socio-technical system map / control-boundary diagram | ✏️ **[link, if I made one]** | ✏️ **[Mine / Team]** |

### Reading → decision
Meadows ranks *information flows* (#6) and *rules* (#5) far above tuning numbers as places to change a system. My shared skills PR changed the rules every teammate's Claude followed, which mattered more than any single screen. Taylor's concern that my wireframe wasn't grounded was an information-flow problem: the research behind it existed in the repo but wasn't reaching him.

> [!WARNING]
> ✏️ **WRITE — insight:** the system we needed to redesign first was our own team? Also: distance was the strongest finding in both Week 3 interviews, so the map put location filters up front. Did Santoni de Sio & van den Hoven shape anything (e.g. showing *why* an event appears)?

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences, "I" not "we"):** map view + filters, the style direction, the shared skills PR, and walking Taylor through my source documents. Taylor merged Sketch 1 and built the event importer.
>
> ✏️ **Growth:** [e.g. from designing screens to designing how the team's AI tools behave]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** Sketch 1 scraped DICE, Eventbrite, Ticketmaster, Meetup, Luma, City of Toronto and Instagram. Whoever controls listings controls what the city looks like in our app. Instagram-only events are hardest to collect, so the system leans toward events that are already popular.

### An honest doubt
> [!WARNING]
> ✏️ **WRITE — my side of the disagreement:** Taylor wrote he hadn't read my documents first. Were my sources strong enough? Did I move faster than the team could follow?
>
> ✏️ **What would change my mind:** [e.g. if testers found the map didn't help them decide]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude (Cowork / Claude Code) | ✏️ **[wireframe build, map view, skills setup]** | ✏️ **[what I chose and checked]** | ✏️ **[chat/session name, date]** |

*Written: Dec 2, 2026*

---

## Week 5 – Oct 8 – Design spike & prioritization: pretotyping and feasibility

> **Decision this week:** test desirability before building more: a "facade" site (sidequest.rsvp) and a testing round with other teams.
> **Thread:** Week 4's worry about grounding became something the team could test instead of argue about.

| Evidence | Link | Whose |
|---|---|---|
| Email to both professors + next-steps summary for the team | Chat "Email to professors about class absence", Oct 8 ✓ | Mine |
| sidequest.rsvp facade site + Instagram/Facebook accounts | Taylor's logbook, Week 5 ✓ | Taylor |
| Data moved to Supabase; Sketch 1 hosted on Render | Commit "Integrated supabase into sketch-1", Oct 8 ✓ | Taylor |
| Merged V2 prototype | Commit "SSIDEQUEST-V2 -MERGED VERSION", Oct 8 ✓ | Kim |
| Mini Essay 1 (human checkpoints erode over time) | Submitted Oct 8 ✓ | Mine |

### Reading → decision
Savoia's rule is "test it before you invest in it," and his **Facade** technique presents something as more finished than it is, to measure real interest. Taylor's sidequest.rsvp did exactly that. It also did something Savoia doesn't mention: the credibility it created is what got us Instagram and Ticketmaster API access.

> [!WARNING]
> ✏️ **WRITE — insight:** a pretotype can unlock supply as well as measure demand? Did the team write an XYZ hypothesis ("at least X% of Y will do Z")? If not, say so honestly.

### What I did
I missed this class to present at the NEXT 36 open house. Before I left, I emailed both professors and gave the team a summary of next steps from our previous meetings. I also submitted Mini Essay 1, on how human checkpoints erode as people get used to the AI.

> [!WARNING]
> ✏️ **WRITE:** what else did I do this week (research, deck, reviewing Kim's V2)?
>
> ✏️ **Growth:** [e.g. handing off work so the team doesn't stall when I'm away]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** platforms decide who gets data. Ticketmaster and Instagram wanted a site and social accounts before granting access, which favours teams that look established, and our supply depends on companies that can revoke access (later, Eventbrite blocked our scraper with a bot check).

### An honest doubt
> [!WARNING]
> ✏️ **WRITE — honest about the absence:** what I missed, how I caught up, and whether decisions that day went somewhere I'd have pushed back on.
>
> ✏️ **What would change my mind:** [e.g. if the testing round showed nobody wanted the core flow]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude (chat) | Drafting the absence email; outlining Mini Essay 1 | Wrote the essay myself; checked the sources it found | "Email to professors" and "Argumentative essay" chats, Oct 8 |

*Written: Dec 2, 2026*

---

## Week 6 – Oct 15 – Building with AI: interaction patterns & the vertical slice

> **Decision this week:** when the app doesn't know something, it says so: user-added events start "Unverified," unreadable links are flagged, and searches end with "Nothing fit that yet."
> **Thread:** Week 5 tested whether people want SideQuest. This week was about whether they can trust what it shows.

| Evidence | Link | Whose |
|---|---|---|
| Events added from a screenshot start Unverified until another attendee confirms | Commit, Oct 14 ✓ | Amy (via Claude Code) ✏️ **[confirm]** |
| "Say when a link can't be read"; missing fields marked in red | Commits, Oct 15 ✓ | Amy (via Claude Code) ✏️ **[confirm]** |
| Sketch 2 coded from the Figma design system | Commits, Oct 16 ✓ | Amy / Kim's Figma ✏️ **[confirm]** |
| Pitch deck for the midpoint demo | Kim's logbook, Week 6 ✓ | Mine |

### Reading → decision
Amershi et al.'s G2 ("make clear how well the system can do what it can do") and G11 ("make clear why the system did what it did") match decisions in this week's build and Sketch 2. Search names the engine behind its matches and ends honestly with "Nothing fit that yet" instead of padding results. PAIR's graceful-failure chapter is why keyword matching takes over, and says so, when the AI is unavailable.

> [!WARNING]
> ✏️ **WRITE — insight:** where did following a guideline change a screen I designed? Was there a guideline we ignored?

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences):** the midpoint pitch deck (which slides, what story), plus any design or research work. Be clear the build commits this week weren't mine.
>
> ✏️ **Growth:** [e.g. turning a messy prototype into a story for a room]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** "Unverified until another attendee confirms" puts users to work checking our data for free, the hidden human labour Crawford calls "Potemkin AI." At scale, who does that labour, and does anyone get credit?

### An honest doubt
> [!WARNING]
> ✏️ **WRITE:** did I contribute to the build this week, or only the deck? How did that feel next to a teammate merging 20 pull requests? Was the app too big for an honest demo?
>
> ✏️ **What would change my mind:** [e.g. if testers trusted Unverified events as much as verified ones]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| ✏️ **[Claude]** | ✏️ **[deck skeleton / copy]** | ✏️ **[what I chose and checked]** | ✏️ **[chat name, date]** |

*Written: Dec 2, 2026*

---

## Week 8 – Nov 5 – Human-AI collaboration & agency

> **Decision this week:** answer the midpoint feedback with a crew agent that mediates group plans but never decides, and change the North Star from "events attended" to "good nights."
> **Thread:** at the midpoint demo (Week 7) reviewers called our branding "a club night" and our North Star host-centric. ✏️ **[How did that land after my Week 2 fight against vanity metrics?]**

| Evidence | Link | Whose |
|---|---|---|
| Feedback → diagnosis → fix table; North Star = good nights; "headless SideQuest" crew agent | Chat "SideQuest event app product review" ✏️ **[start date]** ✓ | Mine |
| Mediator rules: speaks only when it should, a "hang back" command, private budgets, neutral (no paid placement) | Same chat ✓ | Mine |
| Competitor update: Instinct, Continua, Google Tabletop, Posh, Partiful | Same chat ✓ | Mine |
| Feedback sorted into UI/branding vs. product strategy | Kim's logbook (her "Week 9 – Nov 5") ✓ | Kim |

### Reading → decision
Shneiderman's two-axis framework says high automation and high human control can rise together instead of trading off. That's the rule I wrote for the crew agent: it asks the questions, sums up and offers picks (high automation), but never votes or pushes a pick, and the planner locks the plan (high control). The "hang back" command is the group's off switch, his "activate, operate and override."

> [!WARNING]
> ✏️ **WRITE — insight:** which of his danger zones were we closer to: excessive automation (an agent that plans for you) or excessive control (a form nobody fills in)?

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences):** turned the reviewers' feedback into a diagnosis table, proposed the crew agent and the good-nights North Star, scanned competitors. Kim took the branding feedback.
>
> ✏️ **Growth:** [e.g. responding to criticism with a diagnosis instead of defending the old version]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** Shneiderman puts trust in independent oversight. Our neutrality promise (no paid placement inside Crew Blend picks) is a business-model choice: Posh and ad-funded apps earn money from placement. Can a free app stay neutral once it needs revenue?

### An honest doubt
> [!WARNING]
> ✏️ **WRITE:** Kim wrote that the feedback pulled us in too many directions. Did I agree? Did my pivot cause churn for teammates whose work had just landed?
>
> ✏️ **What would change my mind:** [e.g. if crews didn't want an agent in their chat at all]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude (chat) | Diagnosing feedback, competitor research, mediator design | Chose the crew-agent direction and the North Star; checked competitor claims against sources | "SideQuest event app product review" chat |

*Written: Dec 2, 2026*

---

## Week 9 – Nov 12 – Testing & evals I: hypothesis-driven evaluation & reliability

> **Decision this week:** evaluate Sidekick with an automated judge that scores every scripted call, plus a blind A/B test of two voices, instead of vibe checks.
> **Thread:** Week 8 bet that crews want a mediator. This is how we planned to find out.

| Evidence | Link | Whose |
|---|---|---|
| Conversation judge: scores scripted calls for both personas (saying back, words per turn, names, privacy) | `sketch-2/test/sidekick-conversation.js`, Nov 24 ✓ | Mine, built by Claude Code from my brief ✏️ **[confirm]** |
| Blind, counterbalanced A/B voice study (Calm Concierge vs. Plugged-In Friend) | [`sidekick-ab-study-plan.md`](../sketch-2/reference/sidekick-ab-study-plan.md) ✓ | Mine ✏️ **[confirm]** |
| "Make Sidekick sound more conversational" after reading outputs | Commit, Nov 24 ✓ | Mine ✏️ **[confirm]** |
| Synthetic persona crews for testing | PR #50, Dec 1 ✓ | Amy |

### Reading → decision
Husain says you can't fix eval criteria before looking at real outputs, and Shankar et al. call the result *criteria drift*: grading outputs is how you discover what "good" means. That happened in plain sight. After reading Sidekick's first calls, we changed the target from "asks the right questions" to "sounds like a conversation, not a form" (the Nov 24 commit).

> [!WARNING]
> ✏️ **WRITE — insight:** Husain also says never trust an automated judge until it agrees with one real person's grades. Did anyone check ours against a human?

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences):** this week left no commits, so say plainly what I did (reading, the build brief, studio work?). The evaluation pieces landed Nov 22–24 from my brief.
>
> ✏️ **Growth:** [e.g. from "does it work?" to "how would we know it works?"]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** Amy's synthetic personas are LLM-simulated users. Ibrahim et al. warn they flatten marginalized identities (Kim raised the same worry). When cheap simulated testing replaces real people, whose experience goes untested at scale?

### An honest doubt
> [!WARNING]
> ✏️ **WRITE:** a blind A/B test mostly of friends and classmates: what can it really tell us? Is voice even the right thing to test, when the bigger question is whether crews want an agent at all?
>
> ✏️ **What would change my mind:** [e.g. if the judge's scores disagreed with how real testers rated the calls]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude Code | Building the judge and study page from my brief | ✏️ **[approved the study design; chose blind testing and the A/B labels]** | `session_01M6ryCwsjtP81Q1usZGNsmE` ✏️ **[confirm]** |

*Written: Dec 2, 2026*

---

## Week 10 – Nov 19 – Testing & evals II: incidents, trust, escalation & governance

> **Decision this week:** pivot SideQuest from an events marketplace to an agent-first "Type A friend" (Sidekick) that keeps each person's budget private, and build it.
> **Thread:** in Week 3 I wrote that our proposal "doesn't seem any different from other apps." This week the critique said the same: "just another events marketplace."

| Evidence | Link | Whose |
|---|---|---|
| Voice persona research: 5 directions, 2 became the A/B arms | "Sidekick Voice Personas" artifact, Nov 24 ✓ | Mine |
| Build brief + prototype handed to Claude Code | `sidequest-sidekick-build-brief.md` ✓ | Mine |
| Sidekick: conversation design, privacy rules, personas, spending caps (44 commits, Nov 22–24) | [`sketch-2/reference/`](../sketch-2/reference) | Mine, built by Claude Code from my brief ✏️ **[confirm]** |
| Conversation design + updated prototype assigned to me | Granola notes, Nov 19 ✓ | Mine |
| Light-mode visual directions | Kim's logbook ✓ | Kim |
| Eval framework | Granola notes, Nov 19 ✓ | Taylor, Mary |
| Mini Essay 2 (AI failures judged as errors vs. breaches of trust) | Submitted Nov 19 ✓ | Mine |

### Reading → decision
Ibrahim et al. argue the harms that matter most build over repeated interactions, so a system can pass every single-reply check and still hurt someone. That shaped Sidekick's rules: it always says it's an AI and never claims feelings; it never says one person's budget aloud ("fits everyone's budget"); money amounts are stripped from the transcript before the persona sees it; transcripts are deleted when the call ends ([`sidekick-personas.md`](../sketch-2/reference/sidekick-personas.md)). Weir's question, on whose authority something counts as true, is why Sidekick may only use details found in the event listings: no invented venues, reviews or prices.

**From the guest talk:** the bank kept AI for judgment and rules for arithmetic. Sidekick does the same: budget and distance limits are applied in code before the AI sees any events, and Google Places calls have hard spending caps.

> [!WARNING]
> ✏️ **WRITE — insight:** the reading also exposes a risk we *added*, the Duolingo-style notifications (each ping fine, the pattern becomes pressure).

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences):** researched voice personas, wrote the build brief, and one Claude Code session turned it into Sidekick. Wrote Mini Essay 2. Taylor and Mary set up the eval; Kim reworked the visual direction.
>
> ✏️ **Growth:** [before, I designed screens; now I specified how an agent behaves: when it speaks, what it keeps private, when it stops asking]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** Meta AI and Instinct are building agents into the chats people already use, while iMessage and Instagram block third-party bots, so our link card is a workaround on platforms we don't control. Every call costs API and voice minutes, so our most engaged crews are our most expensive. Who can afford to compete here?

### An honest doubt
> [!WARNING]
> ✏️ **WRITE:** about 44 commits came from one AI session working from my brief. I can explain the design decisions, but not every line of code. Is "nobody wants to be the planner" really what stalls a night out, or is it timing and money?
>
> **What would change my mind:** if few testers say "no one decides" is what stalls their plans (answered in Weeks 11–12).

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude (chat) | Persona research; diagnosis; build brief | Picked the two personas and the scope; checked the platform-bot limits | Persona chat and product review chat, Nov 24 |
| Claude Code | Built Sidekick from my brief | Approved the plan before any code; tested the call flow | `session_01M6ryCwsjtP81Q1usZGNsmE` ✏️ **[confirm]** |
| Claude (chat) | Research and review feedback for Mini Essay 2 | Wrote and chose the thesis myself | "AI error versus trust essay" chat, Nov 23 |

*Written: Dec 2, 2026*

---

## Weeks 11–12 – Nov 26 & Dec 3 – Integration, launch & Demo Day

> **Decision this week:** launch in this order: "Crews first. Then hosts. Then we charge." Present the test results honestly, including what went against us.
> **Thread (closing the Week 3 doubt):** Crew Blend started as an AI brainstorm with no interview behind it. The usability test finally put our core premise in front of real people.

| Evidence | Link | Whose |
|---|---|---|
| Self-guided usability test launched Nov 26 (planned Nov 24) | Kim's logbook ✓ | Team |
| Results read honestly: "How we tested it" and "What went against us" slides | Chat "Group project pitch deck", Dec 2 ✓ | Mine |
| Launch-order slide: crews → 5-host pilot → billing | Same chat ✓ | Mine |
| App screenshots for the deck | Chat "Sidequest app screenshots", Nov 26 ✓ | Mine |
| Light-mode visual directions (Paper & Yellow, Ink Sketchbook, Violet Night) | Kim's logbook ✓ | Kim |

**Results** ✏️ **[check against the study export before quoting]**

| Finding | Result | What it says |
|---|---|---|
| Picks accepted, friend voice vs. concierge | 75% vs. 44% | Promising, not proven: 9 of 15 kept the friend voice (p = 0.61) |
| What stalls plans | Timing 11/22, cost 6/22, "no one decides" 2/22 | Challenges our "nobody wants to plan" premise |
| Comfortable sharing budget and dealbreakers | 12 of 15 | Supports private budgets |
| Preferred a form over a call | 9 of 15 | Supports building the link path first |
| Got a saved event's start time right | 18% | Our event details aren't trustworthy yet |
| Voice called "robotic" | ElevenLabs key returned 401, so the built-in voice played | Part of the voice result is a bug, not a design verdict |

### Reading → decision
No reading was assigned. The Week 11 improv session gave me the frame instead: you gain influence by giving up control, and the "straight man" who sets others up does the heaviest work. That's Sidekick's job description: it names conflicts without settling them, and the crew decides.

> [!WARNING]
> ✏️ **WRITE — insight:** also Amershi G2 (Week 6): the 18% start-time result shows we weren't yet showing how well the system knows the facts.

### What I did
> [!WARNING]
> ✏️ **WRITE (2–4 sentences):** built the deck, put the results in honestly (including what went against us), the launch order and the demo script. Kim ran visual directions; the team launched the test.
>
> ✏️ **Growth:** [e.g. presenting evidence that weakens our pitch instead of hiding it]

### Systemic reflection
> [!WARNING]
> ✏️ **WRITE:** "crews first, then hosts" means attendees' data becomes what we later sell to hosts, which sits uneasily with "none of your data is stored." Who benefits if a planning agent becomes the default way friends meet? Sidekick also takes over unpaid social work from whoever usually organizes the group.

### An honest doubt
> [!WARNING]
> ✏️ **WRITE:** only 2 of 22 said "no one decides": our core premise may be wrong, or only part of the story. Most testers were friends and classmates. What would I do next — test timing and cost directly?
>
> ✏️ **What would change my mind:** [e.g. if crews using Sidekick locked more plans than crews planning the usual way]

### AI use (disclose)
| Tool | Used for | What I decided or checked | Session / chat |
|---|---|---|---|
| Claude (chat) | Deck build; reading the study results; market research | Chose which results to show, including those against us; ✏️ **[checked numbers against the export]** | "Group project pitch deck" chat, Dec 2 |
| Claude (chat) | Helped review and organize the information for this logbook (evidence tables from the repo history, entry structure) | Wrote and checked every entry myself | Logbook planning chat, Dec 2 |

*Written: Dec 2, 2026*
