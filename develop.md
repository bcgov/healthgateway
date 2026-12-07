# Agentic Development Workflow

How the team delivers a story with AI agents. Read it before starting a story, whether you are a developer or an agent
working for one.

## Human First

We are a human-first agentic accelerated delivery team. Agents make us faster; people stay in charge of the work and answer for it.

- **A person owns every story.** The developer who picks it up owns the plan, the code, the tests and the pull request,
  whoever typed them. "The agent wrote it" is never an answer in a review.
- **People decide, agents propose.** An agent drafts plans, code and tests and gives a recommendation. The developer
  approves, changes or rejects it. When a choice is the user's, the business's or the team's to make, the agent asks
  instead of guessing.
- **Nothing ships that a developer hasn't signed off on.** The developer reviews the diff, including
  tests and generated files, and can explain it.
- **Agents act on git and the pull request only when asked, and never approve or merge.** An agent commits, pushes,
  replies to review threads or resolves them only when the developer explicitly asks it to, each time. It never opens a
  pull request on its own initiative, and never approves or merges one.
- **Disagreement goes to a person.** When the developer disagrees with the automated reviewer, a second person settles
  it. Neither the developer nor an agent waves a finding away alone.
- **Secrets and production data stay out of prompts.** Never put tokens, passwords or the contents of secret files
  (environment files, local settings, user secrets) into an agent conversation. Never put production data or personal
  information into an agent conversation, a plan or a ticket. Use the team's test data and stubs. Use only AI tools the
  team has approved.

## The Flow at a Glance

```
1. Pick up story ─► 2. Plan with AI ─► 3. Plan review ─► 4. AI implements ─► 5. Developer reviews code
                                          ▲  (gate)                                   │
                                          └──── deviation from the plan ◄─────────────┤
                                                                                      ▼
8. Merge and close ◄─ 7. Human review* ◄─ 6. Copilot PR review ◄──────── 5b. Validate tests
                         (* code review only when the developer disagrees with a Copilot finding;
                            otherwise a validation approval if the branch rules require one)
```

Each numbered stage ends at a **gate**: a point where the agent stops and a person decides whether to go on. An agent
never passes a gate on its own, and answering an agent's questions is not approval to carry on. Approval is an explicit
"go ahead" from the developer.

## 1. Pick Up the Story

**Developer**

- Assign the story to yourself and move it to In Progress, following the team's board practices.
- Check the story is ready: a clear problem, acceptance criteria you can test, designs or copy where the UI changes, and
  any dependencies (other teams, external services, infrastructure, pipelines) named. If it isn't ready, elaborate the
  requirements with the team before planning.
- Create a branch from the main branch, named for the ticket following the team's conventions.

**Gate:** the story is ready and the branch exists.

## 2. Create the Delivery Plan with AI

**Developer**

- Start an agent session at the repo root, so it loads the repository's agent instructions (`AGENTS.md`), and give it
  the story text, acceptance criteria and any technical context.
- Ask for a delivery plan in the format below. Work through it with the agent: challenge the approach, answer its
  questions, and correct anything it got wrong about the code.
- Confirm or change the effort size the agent proposes. The size decides whether the plan needs a second reviewer
  (stage 3).

**Agent**

- Read the repository's agent instructions, those for each area you will touch, and the code the story affects before
  proposing anything.
- Write the plan from the code as it is, not from memory or assumptions. Name real files, classes, routes and tests.
- Propose an effort size from the guide below, with a one-line reason.
- Ask rather than guess when the story, the code or the conventions leave a decision open. List each open question with
  your recommendation.
- Don't write or change any code while planning. Planning is read-only.

### Effort Sizes

| Size | Guide |
|---|---|
| XS | A few lines with no design decision: a typo, copy change or dependency bump (see [Small Changes](#small-changes)). |
| S | One area of one app or service, following an existing pattern. |
| M | Several files in one app or service, or a new pattern, screen or endpoint. |
| L | Several apps or services, or a database migration, API contract, identity, gateway, infrastructure or pipeline change. |
| XL | Too big to review in one sitting: split the story before planning further. |

### Delivery Plan Format

Write the plan in Markdown. Keep it short enough to review in one sitting; a large plan is a sign the story should be
split.

```markdown
# Delivery Plan: <ticket> <story title>

## Summary
What will change and why, in two or three sentences.

## Effort
XS, S, M, L or XL, with a one-line reason. Proposed by the agent, confirmed by the developer.

## Acceptance Criteria
Each criterion from the story, and how the change meets it.

## Approach
The design, and any alternatives considered with why they were rejected. The larger the plan, the more steps or
phases it should be broken into.

## Changes
By step/phase and by project and file: what changes in each. Include configuration, database migrations, API contracts,
infrastructure and pipelines.

## Platforms
Each platform or client affected and how they differ.

## Security, Privacy and Accessibility
Authentication and authorization, sensitive or personal data handled, logging of personal data, new dependencies, and
accessibility impact. Write "None" if there is none, so it's clear it was considered.

## Tests
Unit tests to add or change, and functional tests to add or change.
How the developer will check the change in the running app.

## Deployment
Order of deployment, configuration needed per environment, feature toggles, data clean-up, rollback.

## Out of Scope
What this story will not do.

## Risks and Open Questions
Each with a recommendation and who needs to answer it.
```

**Gate:** the developer is satisfied with the plan, has confirmed its size, and every open question has an answer or an
owner.

## 3. Review the Plan and Attach It to the Ticket

**Developer**

- Attach the plan to the ticket (as a `.md` attachment or pasted into a comment) so the team can see what was agreed.
- Have the plan reviewed before implementation starts:
    - **Always:** you review it yourself against the story and the code.
    - **Also by a second team member** when the plan is sized M or larger.
- Record who reviewed the plan in the ticket. Changes asked for in review go into the plan, and the updated plan replaces
  the attachment.

**Gate:** the plan is approved and attached to the ticket. This is the plan the agent implements.

## 4. AI Implements the Plan

**Developer**

- Give the agent the approved plan and tell it to implement it. For a large plan, have it work in steps and review each
  step before the next.

**Agent**

- Implement the approved plan, and only the plan. Follow the repository's agent instructions and the code nearby.
- Don't widen the scope. Unrelated refactoring, clean-up, dependency upgrades and "while I'm here" fixes are left out; note
  them for the developer instead.
- **Stop and raise a deviation** when the plan turns out to be wrong or incomplete: a file that doesn't exist, an approach
  that won't work, a new decision, or a change the plan didn't name. Explain what you found, propose an update to the plan,
  and wait. Don't work around it quietly.
- Write or update the tests the plan lists, as part of the implementation, not afterwards.
- Run the build, lint and unit tests for the areas you changed, using the commands in the repository's agent
  instructions, and fix what fails. Never disable, skip or weaken a test, a lint rule or an analyzer to get a pass; raise
  it with the developer instead.
- Leave your changes in the working tree. Commit or push only when the developer explicitly asks for it, and only what
  they asked for.
- Finish with a summary: what changed by file, which tests were added, what was run and its result, any deviation from
  the plan, and anything left for the developer to do or decide.

**When the plan changes:** a small change (a file renamed, a helper moved) is noted in the ticket. A change of approach,
scope or anything a plan reviewer would care about goes back to stage 3 for review.

**Gate:** the agent reports the implementation complete.

## 5. Developer Reviews the Code

**Developer**

- Read the whole diff (`git diff`), every line, as if a colleague had sent it to you. You are its author now.
- Check it against the plan and the acceptance criteria: nothing missing, nothing extra.
- Look in particular at the things agents get wrong: invented APIs or settings, error handling that swallows failures,
  logging of personal data, secrets in code, tests that assert the implementation instead of the behaviour, tests that
  can't fail, comments that narrate the code, and changes to unrelated files.
- Ask the agent to fix what you find and review the fix the same way.

**Gate:** you understand every change and would defend it in review.

## 5b. Validate the Unit and Functional Tests

**Developer** (the agent can run these, but you check the results)

- Unit tests: run the tests for every project you changed, and confirm the new tests fail without the change and pass
  with it.
- Functional tests: run the functional and end-to-end tests for the areas you changed, on every affected platform.
- Never change an application or test selector just to make a functional test pass; if they disagree, find out which is
  wrong and say so in the pull request.
- Run the app yourself and walk through each acceptance criterion on every affected platform.
- Note any test you couldn't run, and why, for the pull request.

**Gate:** the tests pass, the acceptance criteria are met, and any gap is written down.

## 6. Open the Pull Request and Resolve the Copilot Review

**Developer**

- Commit, push and open a pull request against the main branch, or ask the agent to commit and push for you. Fill in
  the pull request template: the ticket reference, what changed, the testing done and anything not run, and a link to
  the plan on the ticket.
- Copilot reviews the pull request automatically, and again on each push. Go through every finding:
    - **You agree:** have the agent fix it, review the fix as in stage 5, push, reply on the thread with what you
      changed, and resolve it.
    - **You disagree:** reply on the thread explaining why, and leave it **unresolved**. The pull request now needs a
      human review (stage 7). Don't resolve a finding you disagree with yourself.
    - **It is valid but out of scope:** reply with the ticket you raised for it and resolve the thread.
- Re-run the affected tests after each round of fixes.

**Agent** (when asked to help with findings)

- Assess each finding on its merits against the code; don't accept or dismiss it because of where it came from. Say
  whether you agree, why, and what the fix would be.
- Make only the fixes the developer approves.
- Push, reply on a thread or resolve it only when the developer asks, using the reply they approved. Never resolve a
  thread the developer disputes; that is the human reviewer's decision.

**Gate:** every finding has been fixed and resolved, or answered and left open for a human reviewer. If no finding is
disputed, go to stage 8.

## 7. Human Review (Disputed Findings Only)

A human code review is needed only when the developer disagrees with one or more Copilot findings.

### Approval When No Finding Is Disputed

Where the branch rules require an approval on every pull request, the approval for an undisputed pull request is a
validation step, not a code review. Another developer checks that the criteria are met and, if they are, approves it
straight away:

- the ticket reference and plan link are in the pull request, and the plan on the ticket was reviewed by a second
  person if it is sized M or larger;
- the template records the tests run and any that weren't;
- every Copilot finding is fixed or ticketed and its thread resolved, with none disputed;
- the checks pass.

If a criterion isn't met, they don't approve: they tell the developer what is missing. They don't review the code
itself, though they can raise anything that stands out.

### Review of Disputed Findings

- The reviewer is a team member other than the developer, and preferably one who knows the area.
- The reviewer reads each disputed finding and the code around it, and decides it: they either agree with the developer
  and resolve the thread, or ask for the fix. They can widen the review if what they see calls for it.
- Reviews follow the team's pull request guidance.

**Gate:** every disputed finding is decided and its thread resolved, and the reviewer has approved the pull request; or,
with no disputed findings, the validation approval is given where the branch rules require one.

## 8. Merge and Close

**Developer**

- Merge the pull request once the checks pass, every thread is resolved, and the human review or validation approval is
  given where one is needed.
- Update the ticket: link the pull request, note any deviation from the plan and any follow-up tickets, and move it on.
- If deployment needs steps (configuration, deploy order, data clean-up), make sure they are on the ticket for whoever
  deploys.

## Small Changes

An XS change, a few lines with no design decision such as a typo, copy change or an automated dependency bump, can skip
the written plan: put a one-line description of the change on the ticket instead. Everything else still applies: the
developer reviews every line, runs the tests and resolves the Copilot review. If an agent finds the change isn't as
small as it looked, it stops and a plan is written.

## Rules for Agents

An agent working in this repository follows these rules in every stage, along with the repository's agent instructions.

**Always**

- Find out which stage the developer is in before acting, and work only within that stage.
- Stop at each gate and wait for an explicit go-ahead.
- Base every claim about the code on files you have read in this session.
- Ask when a decision is the developer's, the team's or the business's to make, with your recommendation.
- Say plainly what you did not do or could not check, and report test failures with their output.

**Only when the developer explicitly asks, each time**

- Commit or push.
- Reply on a review thread, with the reply the developer approved.
- Resolve a review thread the developer agrees with or has raised a ticket for.

**Never**

- Approve or merge a pull request.
- Write code before the plan is approved, or go beyond the approved plan without raising a deviation.
- Disable, skip or weaken tests, lint rules or analyzers to make a check pass.
- Read secret files, or put production data, personal information or credentials in code, tests, logs, plans or
  messages.
- Resolve a review thread the developer disputes, or dismiss a finding on your own judgement.
- Change application or test selectors only to make a functional test pass.

## Definition of Done

- [ ] Delivery plan sized, reviewed (by a second person when sized M or larger) and attached to the ticket.
- [ ] Every line of the diff reviewed by the developer.
- [ ] Unit tests added or updated and passing; functional tests run for the affected areas.
- [ ] Acceptance criteria checked in the running app on every affected platform.
- [ ] Pull request template complete, with the ticket reference and plan link.
- [ ] Every Copilot finding fixed and resolved, or disputed and decided by a human reviewer.
- [ ] Approved where the branch rules require it (a validation approval when no finding is disputed) and merged.
- [ ] Ticket updated with the pull request, deviations, follow-ups and deployment steps.
