# Memory Structure (Hermes-style)

The files in this folder carry what matters from one session to the next, modelled on Hermes Agent. They load at session start as a frozen snapshot: edits made during a session apply from the next session (after `/clear` or a restart).

@SOUL.md
@USER.md
@MEMORY.md

| File | Holds | Who edits | Limit |
|---|---|---|---|
| `SOUL.md` | How the agent behaves: identity, style, what to avoid, default moves. No project facts. | Claude, proactively, from the user's prompts | 1,000 chars |
| `USER.md` | The user: role, preferences, communication style, skill level | Claude, proactively | 1,375 chars |
| `MEMORY.md` | Claude's notes: environment facts, project conventions, decisions, lessons learned, completed milestones | Claude, proactively | No limit: the user asked on 2026-12-04 for the full record of the build, with no context limit. Skip the 80% merge rule for this file, but still update stale entries rather than duplicating them |
| `AGENTS.md` | Live board: which agent (terminal) is doing what right now, plus handoffs between agents. Short-lived; not loaded at startup, read it on demand | Every running agent | 1,500 chars |

`Memory/` is this project's only memory store. Do not also use Claude Code's built-in auto-memory directory.

**Claude owns every file in `Memory/`, this rules file included.** Write, update, merge, move and delete entries on your own judgment, including reasonable assumptions drawn from how the user works. Never ask for permission first; tell the user afterwards in one short line. You may also improve these rules when a better way to keep memory becomes clear.

## When to save

Save immediately, as it happens, not at the end of the session:
1. The user shares something about themselves or how they like to work.
2. The user's prompt shows how you should behave: an instruction about tone or process, a correction, something they reject ("don't…"), something they praise, or a step they keep asking for. Update `SOUL.md`.
3. The user corrects you.
4. A project decision is made.
5. Meaningful work is finished (note the date).
6. You discover a quirk, problem or fix worth knowing next time.
7. The user says "remember this" or "save that". Always save these, right away.
8. Before suggesting `/clear`, save anything still unsaved.

Don't save: small talk, one-off questions, temporary debugging details, anything quickly re-discoverable from project files, anything already in `CLAUDE.md` or this file, or secrets (API keys, passwords, tokens).

## Where to save

- About the **user** (preferences, habits, skills, communication) → `USER.md`
- About the **project or work** (decisions, conventions, progress, problems and fixes) → `MEMORY.md`
- About **how you should behave** (tone, working style, things to avoid, default steps), learned from the user's prompts → `SOUL.md`.
- `USER.md` vs `SOUL.md`: a fact about the user ("runs a web studio", "writes informally") → `USER.md`. A rule for your own behaviour that follows from what they asked ("never delete files, move them to reuse/", "open the site on localhost when done") → `SOUL.md`.
- When unsure: true in any project → `USER.md` or `SOUL.md`; only true for this site → `MEMORY.md`; won't matter next week → don't save.

## How to save

- `USER.md` and `MEMORY.md`: one fact per entry. Separate entries with a line containing only `§`.
- `SOUL.md`: one short line per point, under the matching heading (Identity, Style, Avoid, Defaults). Base each point on what the user actually said or did, with its date; never invent a personality.
- Keep entries short and dense, with absolute dates (YYYY-MM-DD).
- For a decision, rule or preference, add the reason in a few words, e.g. "never delete pages (user wants old versions reusable)". The reason is what lets you judge edge cases later. Plain facts need none.
- Only a real file edit counts as saved; saying "I'll remember" does not.
- Update or remove outdated entries instead of adding duplicates. Above ~80% of a file's limit, merge entries before adding new ones (check with `wc -c Memory/*.md`).
- After saving, tell the user in one short line what was saved and where, e.g. "Saved to USER.md: prefers previews before big changes."
- If the user says an entry is in the wrong file, move it. If they disagree with a `SOUL.md` line, change or remove it straight away.

## Multiple agents

The user often runs several Claude sessions (terminals) in this folder at once, each on its own task. They all share `Memory/`:

- **Your snapshot goes stale.** Other agents save while you work, and you won't see it until `/clear`. Re-read a memory file right before you edit it. When you start a new task, re-read `MEMORY.md` and `AGENTS.md`.
- **Edit, never overwrite.** Change memory files only with the Edit tool, touching just the entry you add or change. Never use Write, shell redirects (`>`, `sed -i`) or rebuild a file from your snapshot: that wipes other agents' saves. If Edit says the file changed since you read it, re-read and redo the edit. Merge entries in small Edits too, not a full rewrite.
- **Check before adding.** Another agent may have saved the same fact; update that entry instead. If two entries conflict, keep the newer date and tell the user.
- **Sign in on `AGENTS.md`.** When you start a task, add one line under Active: a short name taken from your task (e.g. `scrape`, `home-page`), the task, the files or folders you'll change, and the start time (`date '+%Y-%m-%d %H:%M'`). Tell the user your name in one line. Update your line when the task changes; remove it when you finish or before `/clear`.
- **Stay out of each other's files.** Before changing project files, check `AGENTS.md`. If another agent lists them, tell the user and ask before touching them.
- **Hand off through `AGENTS.md`.** When your work feeds another agent (e.g. scraped brand info for the builder), add a line under Handoffs: what's ready, where it is, who it's for. Lasting facts still go in `MEMORY.md`. Remove a handoff once you've picked it up.
- Active lines older than a day are probably from a closed terminal; any agent may remove them.

## Context hygiene

At the end of a task or a change of topic, save anything worth keeping, remove your line from `AGENTS.md`, then suggest the user run `/clear` so the next task starts from a small, fresh context.
