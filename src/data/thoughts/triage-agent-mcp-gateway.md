---
title: 'From Nightly Failures to a Triage Agent: Building an AI Agent and an MCP Gateway'
description: 'How I built an MCP gateway, a pydantic_ai triage agent and a feedback loop that learns only from human-confirmed verdicts, in the order it happened.'
date: 2026-12-10
tags:
    - 'AI'
    - 'MCP'
    - 'Test Automation'
    - 'pydantic-ai'
    - 'Observability'
    - 'Evals'
---

## Every morning starts with red

I work in an integration test team for industrial hardware. Dozens of builds run every night, and every morning a new batch of failed tests waits in ELK. Each failure needs a decision: is it the product, the test, the infrastructure (rack, network, power), or a flaky run?

To decide, you click through ELK, Azure DevOps, the wiki, the test repo history and the state of the test racks. An experienced tester does it in minutes because they remember the patterns. A new colleague can lose half a day.

I wanted AI to collect the evidence and draft a verdict that a human only has to approve. The decision stays with us.

Here is how the experiment went, step by step.

## Step 1: Architecture before prompts

I started with a design. I split the LLM application into nine layers:

1. **Foundation model.** Claude via the GitHub Copilot API. One model runs the agent, a stronger one acts as judge, and a cheap one scores runs continuously.
2. **System prompt.** Versioned instructions with a `prompt_version`.
3. **RAG.** An index of the wiki and documentation.
4. **Tools & MCP.** Every internal system behind a single gateway.
5. **Access control.** Every tool is marked read-only or write, and each backend has its own login.
6. **Guardrails.** Read-only by default, a human approves actions, and every run has token and request limits.
7. **Cache & routing.** Caching in the gateway and a cheap model wherever it is good enough.
8. **Observability.** OpenTelemetry and Arize Phoenix.
9. **Evals.** A golden set, replay tests, LLM-as-judge and online evals.

The layers paid off later. Each decision had an obvious home, so nothing ended up crammed into one giant prompt.

![Architecture of the triage agent, MCP gateway, feedback loop and observability](./img_triage-agent/architecture.svg)

**Why start with layers?** Most agent demos start with a prompt and a few tools, and everything else gets bolted on later. I knew from the start that I would need permissions, limits, tracing and a way to measure quality, so I gave each of them a place before writing code.

## Step 2: One MCP gateway in front of everything

The first big piece was an MCP gateway, a single server that exposes tools through the Model Context Protocol:

- ES|QL queries against ELK
- Azure DevOps builds, work items and pull requests
- wiki and documentation search
- OPC UA and test rack status

**Why a gateway instead of tools inside the agent?** Three reasons. My Python agent, Copilot in VS Code and the Copilot desktop app all use the same tools, so I write each integration once. Security lives in one place: every tool is tagged `read` or `write`, an agent only gets the tools it is allowed to use, and a human finishes each backend login in the browser. And caching and telemetry come with it, so repeated queries are cheap and every call shows up in the traces.

I also wrote rules for failure. When a backend does not answer, the agent says it does not know and stops. It must not fill the gap with a guess.

## Step 3: A triage agent with `pydantic_ai`

I built the agent with pydantic_ai, mainly for structured output:

- The agent never returns free text. It has to call a `submit_triage` tool with a strict Pydantic schema: category, confidence, evidence, possible duplicate bugs and proposed actions.
- An `output_validator` raises `ModelRetry` when the output does not hold up, for example a verdict with no evidence, and the model corrects itself.
- `UsageLimits` caps the requests and tokens a single run can spend.
- `MCPToolset` plugs in the gateway's tools.

The first version pulled failures from ELK, grouped them by error signature, ran the LLM on each group and wrote a markdown report. A day later it ran as an Azure DevOps pipeline job.

**Why structured output?** A pipeline cannot act on a paragraph of prose. With a schema, the report, the duplicate check and the evals all read the same fields, and a missing piece of evidence is a validation error instead of something a human has to notice.

## Step 4: Observability

**Why trace an agent?** When the agent gets a verdict wrong, I want to see which tools it called, what came back and how many tokens it burned. Reading the final answer tells me none of that. So I instrumented the agent and the gateway with OpenTelemetry and sent the traces to Arize Phoenix.

What I learned:

- Traces and spans do the real work: one run and every step inside it.
- Sessions only group runs. They become useful once the root span carries the input and output.
- Token counts come straight from the model's `usage` response. The cost Phoenix shows is an estimate based on public prices.
- Prompt and response content can be switched off with one environment variable, so only metadata leaves the machine.

## Step 5: The first real case

I ran the agent on a real nightly build with a single failed test. It collected data from ELK and Azure DevOps and called the failure a product bug, a duplicate of an existing bug report.

When I checked it by hand, the test repo's pull request history told a different story. A recent test change asserted the opposite of a product behaviour that was already tracked as a known bug. It was a test issue, and no new bug was needed.

The agent had the right tools but stopped digging too early, and it had no way to learn from my correction. The next step fixed both.

## Step 6: A graph, feedback and memory

I rebuilt the agent as a graph with `pydantic_graph`:

```
Collect → Group → RecallMemory → Assess → Verify → Report
                       │                    │  ▲
                       │                    └──┘  (loop back, max N rounds)
                       └── known case confirmed by a human → Report (no LLM)
```

- **Verify** checks that the verdict has evidence, that a cited duplicate bug is still open, and that the verdict does not contradict the heuristics. Anything it cannot settle gets a *needs human* flag.
- State is saved after every node, so an interrupted run can continue with `--resume`.
- **Feedback** comes in through `approve`, `reject` and `correct` commands and lands in `feedback.jsonl`, the single source of truth.
- **RecallMemory** reuses a human-confirmed verdict for an identical case without calling the LLM. After I corrected the demo build, the re-run took 9 seconds with zero LLM requests. For similar cases, confirmed examples go into the prompt as few-shot examples.

The agent learns only from verdicts a human confirmed, never from its own output.

**Why a graph instead of one agent loop?** In a plain agent loop the model decides every step: which tool to call, when to stop, whether it has enough evidence. My first real case showed what happens when it stops too early. In the graph, collecting, grouping, recalling memory and writing the report are ordinary code. The LLM only works in Assess, and Verify can send it back. Each node can be tested on its own, and a run can resume from the last node instead of starting over.

**Why learn only from humans?** If the agent learned from its own verdicts, one wrong answer would turn into a confident pattern. Human-confirmed cases are slower to collect, but each one is correct.

## Step 7: Evals with a golden set, replay and LLM-as-judge

**Why evals?** Without measurement I cannot tell whether a prompt or model change made the agent better or worse. "It looked fine on the last build" is not a test. So I added:

- **Golden set.** Cases whose correct answer a human confirmed. The demo build was the first one.
- **Replay.** Every run records its tool responses in `tool_calls.jsonl`. Tests play those back instead of querying live systems, so they are fast and repeatable.
- **Regression tests.** Every change re-runs the whole golden set, so I see a regression before users do.
- **LLM-as-judge.** Category and duplicate are checked deterministically. A different model with a different prompt scores the reasoning on a rubric: evidence, no invented facts, agreement with the human, and quality of the proposed actions.
- **Online evals.** Optionally, the cheapest model scores production runs that no human has reviewed.
- **Annotations in Phoenix.** `human_review` comes from people, `eval_judge` and `online_eval` from LLMs. A `feedback stats` command shows how often the AI agrees with humans and how scores move over time.

The judge makes mistakes too. It flagged bug numbers from a human correction as invented, because it never saw them in the tool responses. I fixed it by giving the judge the same reviewed cases a human reviewer would see.

**Why a different model as judge?** A model grading its own answer with the same prompt tends to agree with itself. A different model with its own rubric catches more, and the deterministic checks on category and duplicate do not depend on any model at all.

## How this compares to a typical agent setup

The common way to build an agent today is a system prompt, a handful of tools wired straight into the agent, and a loop where the model decides each step until it produces an answer in chat. That is fast to start, and for a first prototype it is fine. Here is where my setup differs:

| | Typical agent | This setup |
|---|---|---|
| Tools | Wired into each agent, each with its own auth | One MCP gateway shared by every client, tools tagged read or write |
| Output | Free text in a chat | Validated schema, retried when evidence is missing |
| Control flow | The model decides every step | A graph with fixed steps; the LLM only assesses, and Verify can send it back |
| Missing data | The model often fills the gap | The agent stops and says it does not know, or flags *needs human* |
| Learning | Prompt tweaks by feel | Human feedback, memory of confirmed cases, a growing golden set |
| Quality | "The demo looked good" | Replay regression tests, LLM-as-judge, online evals |
| Cost | Every run calls the LLM | Confirmed cases skip the LLM, gateway cache, cheap model where it is enough, usage limits |
| Debugging | Scroll through the chat | Traces and annotations in Phoenix |

The price is more work up front. The gateway, schemas, graph and eval harness all had to exist before the agent was useful. What I got for it is an agent I can measure, and a human who reviews instead of re-investigating.

## Step 8: The meta-experiment, built by AI developers

The project was also an experiment in building software differently. I gave short instructions, in Slovak, to one coordinator chat in the Copilot app. The coordinator designed the system, drew the diagrams and split the work into child sessions, each with its own git worktree and branch. The child sessions wrote code, ran tests, committed and reported back. Pull requests stayed a human decision.

I built it over two weeks, alongside my regular work, including tests and eval scenarios. All tests pass.

**Why not one coding agent in the IDE?** The usual agentic workflow is one Copilot agent in VS Code working on one task while I watch and review each step. That works for a feature. For a whole stack it meant I was the bottleneck. With a coordinator, the gateway, the agent and the evals moved forward in parallel sessions, each isolated in its own worktree, and I reviewed results instead of keystrokes. The trade-off is that I had to check every report more carefully, because I was not watching the work happen.

What I learned:

- Verify every "done". Once, a report with an old date gave away that the output had been written somewhere else.
- Context runs out. Important decisions belong in files, not only in the chat.
- Rules must be written down: which models are allowed, no pull requests without a human, no touching my own checkouts.

## What's next

- Start the agent automatically when a build fails, or on request from Teams.
- Approve, reject and correct buttons in the report instead of the CLI.
- A shared team Phoenix with common metrics.
- A 15-minute Friday loop: review the wrong verdicts, grow the golden set, improve the prompt.

The model is the part I can swap. The gateway with clear permissions, the structured output, the tracing, the human feedback and the golden set are what make the agent measurable, and they stay when the model changes.
