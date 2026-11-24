# DRAFT: "Too many consoles in use": how my AI agents ran Windows out of terminals, and the Kiro hook that saved my hackathon

*Draft for Ramsi to edit into her own voice before publishing. Written as part
of the Kiroween Hackathon 2026 (#KiroweenHackathon26). Every number below is
from this project's logs and DevLog.*

---

I'm building **WordArt Revival** for Kiroween 2026: a Windows 98-style app
where you style an alphabet with sliders and download a real, installable
font. I let Kiro run long workflows for me (a coder agent, an independent
reviewer agent and a commit agent for every task in a spec), sometimes
overnight while I sleep.

Then one evening, every single command started failing:

```
bash.exe: *** fatal error - console device allocation failure -
too many consoles in use, max consoles is 32
```

Not just the agents' commands. Mine too. Even `echo hi`.

## What was actually happening

I opened Task Manager. **64 `bash.exe` processes.** Each Git Bash shell on
Windows is really two processes (a launcher and the real bash), so that is
exactly **32 shells**: Git Bash's hard limit.

AI coding agents run each command in a shell, and they rarely go back and
close it. On a quick chat, nobody notices. On a workflow with 30 agent steps
over a night, the shells pile up until there are none left. On macOS or
Linux this would quietly waste some memory. On Windows with Git Bash, it hits
a wall at 32 and everything stops.

## The first theory was wrong, and a hook proved it

My first idea: "each finished agent session keeps its shell". So Kiro added
a **SessionStart hook** that counts open shells every time an agent session
starts and warns at 24.

Its log disproved the theory within an hour:

```
count shells=7
count shells=8
count shells=10
```

…and then the next failure hit 32. The count jumped from **10 to 32 inside a
single agent session**, so the leak was not about sessions at all. Kiro then
tested candidates one at a time (plain commands, `timeout`, test runs,
commands killed by the tool's timeout, a file-save hook). None leaked on
their own. The exact cause is still unknown, and I've reported it.

## The fix that works whatever the cause: a guard

If you can't find the leak, you can still stop it from hurting you. Kiro
wrote a **PreToolUse hook** that runs before *every* shell command:

```json
{
  "name": "shell-leak-guard",
  "trigger": "PreToolUse",
  "matcher": "shell",
  "action": { "type": "command", "command": "node tools/reap-shells.mjs --guard" }
}
```

The script counts Git Bash shells. At **28 of 32**, it exits with code 2,
which blocks the command and tells the agent to stop and ask for a cleanup.
So the workflow pauses safely *before* everything breaks, instead of failing
halfway through a task. It costs about 0.8 seconds per command.

It worked: over the next day it stopped the workflow at 28, 30, 28 and 26
shells, and nothing broke.

## The mistake (because there's always one)

The obvious next step was automatic cleanup: kill shells that are idle.
Kiro wrote that, then tested it by spawning 5 throwaway shells. It closed
**10**. The other 5 were idle shells belonging to *running* agents. Under Git
Bash, a shell waiting between commands looks exactly like a leaked one.

So automatic killing was dropped. The script only counts, warns and blocks.
Cleanup is a manual command (`npm run reap-shells`), run only while every
workflow step is paused.

## The guard that locked its own door

One night the guard blocked the workflow at 30 shells (good!), and then
blocked the cleanup command too, because the cleanup is also a shell
command. I was asleep.

The fix: while a file called `scratch/guard-pause` exists, the guard lets
everything through. Kiro creates it with a *file* tool (which the shell guard
doesn't intercept), pauses the workflow, runs the cleanup, deletes the file
and resumes. It has been used five times now, with no lost work.

## Then my whole IDE crashed

Two hours of a frozen IDE, then a hard restart. This time it wasn't the
shells. I had VS Code and Docker running as well, and Kiro's test runner was
starting **one worker per CPU core (20)**, each loading all six fonts.
Afterwards, a stray test run was still holding **2.7 GB** with one worker at
1.3 GB, and the machine had **0.9 GB free of 16 GB**.

Two fixes:
- Vitest is capped at **6 workers**. Memory, not CPU, is the limit on a 16 GB
  laptop.
- I quit Docker Desktop while workflows run. Free memory went to 3.9 GB.

Nothing was lost in the crash: every task is its own commit, and the Kiro
workflow resumed from the exact step that was interrupted.

## Why this keeps happening with every AI assistant

Agents open a fresh shell per command on purpose: it isolates commands from
each other, lets several agents work in parallel, and makes a hung command
easy to abandon. Cleaning up is the hard part. On Windows, killing a process
doesn't kill what it started, so a killed shell can leave test workers alive.
Tools that keep one persistent terminal per agent, run everything in a
disposable container, or use Windows job objects mostly avoid it. It just
isn't solved everywhere yet.

## What I'd tell another Windows user

1. If commands suddenly fail with "too many consoles", count `bash.exe` in
   Task Manager. Halve it to get shells.
2. Kill them from PowerShell (it doesn't need Git Bash):
   ```powershell
   Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -like '*\Git\usr\bin\*' -or $_.ExecutablePath -like '*\Git\bin\*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
   ```
3. Add a PreToolUse guard hook so it can never surprise you mid-task.
4. Cap your test runner's workers on a 16 GB machine.
5. Let a hook's log test your theory before you build the fix.

## What I learned about Kiro

Hooks aren't only for linting on save. Here they became **process
guardrails**: a sensor (SessionStart log), a circuit breaker (PreToolUse
guard) and a way back in (the pause file). And because every Kiro workflow
task commits separately and runs can pause and resume, a crashed IDE cost me
time, not work.

The project, its hooks and the full DevLog: *(link to the repo)*

---

*Notes for Ramsi before publishing:*
- *Rewrite the intro and ending in your own words. The judges score
  "original thoughts vs AI writing", and your voice is the point.*
- *Add the repo link once it's public, and the itch.io link.*
- *Optional: a screenshot of Task Manager with the 64 `bash.exe`, if you
  still have one; your Task Manager screenshot of the Node processes also fits.*
- *Platforms: dev.to, Medium or Hashnode all count as third-party blogs.
  The Bonus Blog Prize needs a public post about Kiro and the project,
  published during the submission period, mentioning Kiroween Hackathon 2026.*
