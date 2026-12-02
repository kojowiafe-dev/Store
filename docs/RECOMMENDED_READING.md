# Recommended Reading — Growing as an Engineer in the AI Era

> A reading plan rather than a pile of books. It's grouped by what each book
> teaches, ordered so earlier books make later ones easier, and tied back to
> lessons in [ENGINEERING_LESSONS.md](./ENGINEERING_LESSONS.md) so you can see
> the ideas in code you've already worked on.
>
> Editions change; buy the latest one. Books marked **(free)** are legally
> available online from the authors or publishers.

---

## Why read books when AI can write code?

AI assistants are very good at producing code that *looks* right. Your value
moves to the things they're weakest at:

- **Judgment:** knowing which problem to solve, and what "done" means
  (Lesson 15: Supabase vs Fastify).
- **Spotting what's wrong:** a silent fallback, a missing index, a column RLS
  doesn't protect (Lessons 2, 6, 9). You can't review what you don't
  understand.
- **Systems thinking:** how a change in one place breaks something three
  layers away (the sitemap serving demo data).

The books below build exactly those muscles. Use AI to go *faster*; use
fundamentals to go in the *right direction*.

---

## Stage 1 — Craft: writing code other people can live with

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **The Pragmatic Programmer** (20th Anniversary Ed.) | David Thomas, Andrew Hunt | The best single book on professional habits: DRY, tracer bullets, "don't live with broken windows". Start here. | Lessons 13, 16 |
| **A Philosophy of Software Design** | John Ousterhout | Short and sharp. "Deep modules", hiding complexity, why small functions aren't automatically better. | Lesson 13 (`storeValidatedImage`) |
| **Refactoring** (2nd Ed.) | Martin Fowler | How to change code safely in small steps. The catalogue of refactorings is a vocabulary you'll use for life. | Lesson 16 |
| **Tidy First?** | Kent Beck | Tiny book on *when* to clean up versus ship, and separating tidying from behaviour changes. | Lesson 16 |
| **Effective TypeScript** (2nd Ed.) | Dan Vanderkam | 80+ concrete items on using the type system well, directly relevant to this codebase. | Lesson 12 |

## Stage 2 — Data: the part that outlives your code

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **Designing Data-Intensive Applications** | Martin Kleppmann (2nd Ed. with Chris Riccomini) | *The* book on databases, replication, consistency, transactions and stream processing. Read it slowly, twice. | Lessons 7, 8, 9 |
| **SQL Performance Explained** / *Use The Index, Luke* **(free online)** | Markus Winand | Indexes explained from first principles, including why the leading column matters. | Lesson 9 |
| **The Art of PostgreSQL** | Dimitri Fontaine | Write SQL as a real language instead of hiding from it behind an ORM. | Lessons 2, 9 |
| **Database Internals** | Alex Petrov | How B-trees, storage engines and distributed databases actually work. Read after DDIA. | Lesson 9 |

## Stage 3 — Security: thinking like an attacker

| Book / resource | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **OWASP Top 10** and **OWASP ASVS** **(free)** | OWASP | The checklist the industry uses. ASVS turns "be secure" into testable requirements. | Lessons 1–5 |
| **Alice and Bob Learn Application Security** | Tanya Janca | Friendly, practical introduction to secure design for developers. | Lessons 3, 4 |
| **Web Application Security** (2nd Ed.) | Andrew Hoffman | Recon, attack and defense for modern web apps, with each topic taught from both sides. | Lessons 1, 3 |
| **Threat Modeling: Designing for Security** | Adam Shostack | How to *systematically* find holes before attackers do (STRIDE, data-flow diagrams). | Lesson 1 (trust boundaries) |

## Stage 4 — Reliability: keeping it running

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **Release It!** (2nd Ed.) | Michael T. Nygard | Stability patterns (timeouts, circuit breakers, bulkheads) and real production failure stories. | Lessons 6, 7 |
| **Site Reliability Engineering** **(free online)** | Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (Google) | SLOs, error budgets, monitoring, postmortems. Read the chapters on monitoring and postmortems first. | Lesson 6 |
| **Observability Engineering** | Charity Majors, Liz Fong-Jones, George Miranda | Going from "we have logs" to "we can answer any question about production". | Lesson 6 (`[repository]` logs) |

## Stage 5 — Architecture: systems and trade-offs

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **Fundamentals of Software Architecture** | Mark Richards, Neal Ford | Architecture styles, trade-off analysis and ADRs. | Lesson 15 |
| **Software Architecture: The Hard Parts** | Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani | Splitting data and services, and when *not* to. | Lesson 15 |
| **Monolith to Microservices** | Sam Newman | Read it to learn when a monolith is the right answer (it usually is at our scale). | ADR-001, ADR-006 |
| **Thinking in Systems** | Donella H. Meadows | Not a software book: feedback loops and unintended consequences in any system. | Lesson 6 |

## Stage 6 — Testing

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **Unit Testing: Principles, Practices, and Patterns** | Vladimir Khorikov | What makes a test valuable versus just "coverage". Excellent on mocks. | Lesson 14 |
| **Test-Driven Development: By Example** | Kent Beck | The original, short and hands-on. | Lesson 14 |

## Stage 7 — Algorithms and computer science

| Book | Author(s) | Why it's here | Connects to |
|---|---|---|---|
| **Grokking Algorithms** (2nd Ed.) | Aditya Bhargava | Illustrated, gentle. Good if data structures feel shaky. | — |
| **The Algorithm Design Manual** | Steven S. Skiena | The practical one: how to *recognize* which known problem you're facing. | Lesson 8 (rate-limit algorithms) |
| **High Performance Browser Networking** **(free online)** | Ilya Grigorik | TCP, TLS, HTTP/2, the network costs behind "why is my page slow". | Lesson 11 |

## Stage 8 — Building with AI

| Book | Author(s) | Why it's here |
|---|---|---|
| **AI Engineering: Building Applications with Foundation Models** | Chip Huyen | The best overview of building real products on LLMs: evaluation, RAG, agents, cost and latency. Start here for AI. |
| **Designing Machine Learning Systems** | Chip Huyen | The production side of ML: data, deployment, monitoring. |
| **Hands-On Large Language Models** | Jay Alammar, Maarten Grootendorst | Visual, practical intuition for how LLMs, embeddings and retrieval work. |
| **Build a Large Language Model (From Scratch)** | Sebastian Raschka | Implement a small GPT yourself. Demystifies the tools you use daily. |
| **Prompt Engineering for LLMs** | John Berryman, Albert Ziegler | How models read prompts, written by engineers who built GitHub Copilot. |
| **Co-Intelligence** | Ethan Mollick | Non-technical: how to work *alongside* AI effectively, and where it fails. |

## Stage 9 — Career and the human side

| Book | Author(s) | Why it's here |
|---|---|---|
| **The Software Engineer's Guidebook** | Gergely Orosz | A map of the career from junior to staff: what each level is actually expected to do. |
| **The Staff Engineer's Path** | Tanya Reilly | Influence, technical direction and "glue work". Read once you're comfortable shipping. |
| **Accelerate** | Nicole Forsgren, Jez Humble, Gene Kim | Research-backed evidence on what makes engineering teams fast *and* stable. |
| **Deep Work** | Cal Newport | Focus is the scarce resource, more so with AI tools competing for your attention. |

---

## A suggested path

You don't need to read all of this. A realistic first year:

1. **Months 1–2:** *The Pragmatic Programmer*, then *A Philosophy of Software Design*.
2. **Months 3–5:** *Designing Data-Intensive Applications*, plus *Use The Index, Luke* alongside it (free).
3. **Month 6:** OWASP Top 10 (free) and *Alice and Bob Learn Application Security*.
4. **Months 7–8:** *Release It!*, plus the monitoring and postmortem chapters of the SRE book (free).
5. **Months 9–10:** *AI Engineering* (Chip Huyen).
6. **Months 11–12:** *Fundamentals of Software Architecture*, then *The Software Engineer's Guidebook*.

Keep *Effective TypeScript* and *Refactoring* on your desk as references
rather than reading them cover to cover.

## How to read technical books so they stick

- **Read with the code open.** After each chapter, find one place in this
  repo where the idea applies, or where it's violated.
- **Write it down in your own words.** One paragraph per chapter. If you
  can't explain it simply, re-read that section.
- **Do one exercise** from `ENGINEERING_LESSONS.md` per topic you read.
- **Ask AI to quiz you, not to summarize for you.** "Ask me five questions
  about Chapter 7 of DDIA and correct my answers" builds understanding;
  a summary skips the part that does.
- **Teach it.** Explaining indexes or idempotency to another student is the
  fastest way to find the gaps in your own understanding.

---

*Curated December 2026.*
