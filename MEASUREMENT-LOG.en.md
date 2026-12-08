# Measurement log

English · [Türkçe](OLCUM-GUNLUGU.md)

It is not yet known what this method costs, or what it gains, compared with one person working in a single session.
This page is where the answer accumulates. **The first measurement entry is published on Friday 4 December 2026, and the next three on the following three Fridays (11, 18 and 25 December 2026).**
The measurement ends with those four entries, about one month; the last entry sums up the result.

## How it is measured

- The "Ölçüm" (measurement) section at the end of every task file: duration, number of rounds, bugs caught and at which stage, decisions that went to the owner.
- `araclar/olcum.py`: from session logs, tokens, messages, subagent calls and estimated active time per role; from git history, commit counts.
- Projects are referred to by code name. No message text, names or file contents go in here.
- Every number that is an estimate is marked "estimate". Anything that cannot be measured is written down as "not measured"; it is neither left blank nor made up.
- The numbers are published as they are, even if they come out weak or mixed. A published entry is not edited afterwards; if an error is found, it is written up as a correction in the next entry.
- Every entry states which version of the tool it was measured with (the kit's commit id). If the tool has changed, that entry cannot be compared with earlier ones, and the entry says so.

## Entry template

```
### DD.MM.YYYY · period: DD.MM – DD.MM (N working days)

Tool version: the kit's commit id (`git -C ~/ProxyTeam rev-parse --short HEAD`)

| Measure | Project A | Project B | Note |
|---|---|---|---|
| Tasks closed | | | from task files |
| Tasks accepted in the first round | | | those with round count 1 |
| Bugs caught: plan / review / independent eye / pre-production / production | | | by stage; "pre-production" was added on 08.12.2026 (after the merge: dev environment and end-to-end tests) |
| Decisions that went to the owner | | | |
| Tokens: output / cache write / cache read | | | olcum.py, total of the three roles |
| Owner's active time (estimate) | | | olcum.py; only time spent writing messages |
| Comparison with a single session | | | if done: which work, what result |

Observation (not measurement): ...
Definitions changed or errors fixed in the measurement during this period: ...
```

## Entries

### 25.11.2026 · starting point

No numbers; this entry is the baseline.

- The method has been in use on two projects, by one person, for a few days. Measurement was not on the agenda when it was set up.
- An attempt to measure retroactively from the logs showed that time-based measures depend heavily on definitions: whether subagent logs are counted,
  how long-running tool calls are treated and whether pasted role prompts count all changed the result noticeably. Those numbers are therefore not published here;
  the related bugs in the measurement tool have been fixed.
- As of today, task files carry an "Ölçüm" section.
- Observation (not measurement): fewer interruptions, decisions on record, and work that moved faster and in better order.
- Whether this costs more or fewer tokens than a single session is not known.

Schedule: Friday 04.12.2026 (first measurement), 11.12.2026, 18.12.2026, 25.12.2026.

### 08.12.2026 · period: 25.11 – 07.12 (9 working days, 13 calendar days)

This entry was promised for 04.12.2026; it is four days late. The period was therefore extended to the end of 07.12.

Tool version: `e59a47d` (`olcum.py` has not changed since 26.11.2026)

| Measure | ATLAS | KUZEY | Note |
|---|---|---|---|
| Tasks closed | not measured | 31 | the measurement section in ATLAS task files holds technical measurements only |
| Tasks accepted in the first round | not measured | 9 / 22 | KUZEY: the round field is empty in 9 tasks; those were not counted |
| Bugs caught: plan / review / independent eye / production | not measured | 3 / 3 / 9 / 0 | KUZEY: 3 more bugs fall outside these groups; the field is empty in 9 tasks |
| Decisions that went to the owner | not measured | not measured | the KUZEY field counts contacts, not decisions (20) |
| Tokens: output / cache write / cache read | 27.5 million / 122.8 million / 11.36 billion | 8.6 million / 24.9 million / 2.76 billion | olcum.py, total of the three roles |
| Owner's active time (estimate) | 2,009 min | 1,155 min | the same person; the two may overlap and are not added up |
| Team's active time (estimate) | 8,118 min | 2,279 min | time during which at least one session was active |
| Time the team worked while the owner was not active (estimate) | 6,417 min (79%) | 1,326 min (58%) | as a share of the team's active time |
| Owner's messages | 458 | 254 | |
| Proxy decisions (mentioned in messages) | 301 | 104 | across the logs of the three roles; one decision can appear in more than one log |
| Commits / new task files / new decision records | 1,042 / 49 / 23 | 498 / 76 / 11 | from git history |
| Comparison with a single session | not done | not done | |

Observation (not measurement): on both projects the team kept working while the owner was not active. What that added to the work cannot be read from these numbers.

What these numbers do not say:

- Token counts alone do not mean "expensive" or "cheap"; there is no single-session measurement to compare with.
- Cache read is a large number, but it does not weigh the same as output tokens. Cost was not calculated.
- The period includes the kit's own updates and, on KUZEY, retroactive fixes; these are extra work, not the day-to-day cost of the method, and could not be separated out.
- On KUZEY the merge and production upgrade counts came out 0: the project does not use the commit subject pattern. The number does not mean "it never happened".
- On KUZEY one session log with no clear role was left out; 67 older task files without a measurement section were not counted either.

Definitions changed or bugs fixed in the measurement this period: none. Four rows were added to the template (team's active time, work while the owner is away, message and decision counts, commits); they will be kept in the next entries.

Gap to close in the next entry: ATLAS does not keep task counts. If it has not started by the 11.12 entry, those rows will say "not measured" again.
