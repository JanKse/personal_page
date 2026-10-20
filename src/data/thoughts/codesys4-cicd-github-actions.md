---
title: 'From IDE to Pipeline: CI/CD for CODESYS 4 with GitHub Actions'
description: 'How CODESYS 4''s text-based projects and c4-cli bring real CI/CD to PLC code — a concrete GitHub Actions setup with compile gate, release automation, and hardware-free behavioral testing on a virtual controller.'
date: 2026-10-20
tags:
    - 'CI/CD'
    - 'CODESYS'
    - 'PLC'
    - 'DevOps'
    - 'IEC 61131-3'
---

> Context: CODESYS 4 (released Sep 2026) turns a PLC project into a **folder of text files** with a **command-line tool, `c4-cli`**. That is the missing piece that lets PLC code live in a real CI/CD pipeline — not through fragile scripting add-ons, but natively. This article connects that change to a concrete GitHub Actions setup.

---

## 1. Why this is a big deal for PLC people

For decades a PLC project was one binary blob. You could put it in Git, but you couldn't *diff* it, *review* it, or *build* it on a server. "Version control" meant `machine_final_v3_REALLY_final.project` in a shared folder.

CODESYS 4 changes three things that matter for automation (summarised from Simon Adamek's CODESYS 4 breakdown):

1. **The project is a folder of text files** — `.fbslib` (libraries), `.fbsdev` (device projects), `.fbsws` (workspaces); JSON/XML/plain text inside. Git diffs them like source code.
2. **Deterministic dependencies** — `Libraries.json` (version ranges like `3.5.*`) + `Libraries.lock.json` (exact resolved versions + SHA384). The build server uses *exactly* the libraries your laptop used.
3. **A real CLI, `c4-cli`** — build a compiled library, pack a source archive, or compile a boot application **with no IDE and no license on the build machine** (free until end of 2028).

Points 1–3 are the three preconditions every software team already relies on. Now PLC code gets them too.

---

## 2. The mental model: PLC code as a software artifact

```
   Engineer (CODESYS 4)              GitHub                       CI runner (self-hosted)
   ──────────────────                ──────                       ───────────────────────
   edit ST in .fbslib      push /    ┌─────────────┐   triggers   ┌──────────────────────┐
   folder of text files ─────────▶   │ Pull Request │ ──────────▶ │ GitHub Actions job   │
                            PR        └─────────────┘              │ 1. c4-cli restore    │
                                            ▲                      │ 2. c4-cli build      │
                                            │  status check        │ 3. c4-cli library    │
                                            │  (pass / fail)       │    save-compiled     │
                                            └──────────────────────│ 4. upload artifact   │
                                                                   └──────────────────────┘
   PASS → merge allowed                                            FAIL → red check, blocked
```

The key realisation: **a bad build fails like bad code** — at the pull request, in the office, not during commissioning at the machine.

---

## 3. Repository layout

```
my-st-library/
├─ src/
│  └─ MyLib.fbslib/            # the CODESYS 4 library (folder of text files)
│     ├─ Libraries.json        # declared dependencies (ranges)
│     ├─ Libraries.lock.json   # resolved exact versions + SHA384
│     └─ ... POUs as text ...
├─ .github/
│  └─ workflows/
│     └─ build.yml             # the pipeline below
├─ CHANGELOG.md
└─ README.md
```

Because everything under `src/` is text, a reviewer sees a real diff on a PR:

```diff
  FUNCTION_BLOCK FB_Motor
  VAR_INPUT
-     rSpeedSetpoint : REAL;
+     rSpeedSetpoint : REAL;   // 0..100 %
+     bEnable        : BOOL;
  END_VAR
```

---

## 4. A concrete GitHub Actions workflow

`c4-cli` is a native tool, so the pipeline is just shell steps. The one real constraint: `c4-cli` must be installed on the runner, so you use a **self-hosted runner** (a small Windows or Linux box / VM with CODESYS 4 installed). No CODESYS license is needed for the build until 2028.

```yaml
# .github/workflows/build.yml
name: Build CODESYS 4 Library

on:
  pull_request:
    paths: ["src/**"]
  push:
    branches: [main]
    tags: ["v*"]

jobs:
  build:
    runs-on: [self-hosted, codesys4]      # your runner with c4-cli installed
    defaults:
      run:
        working-directory: src/MyLib.fbslib
    steps:
      - uses: actions/checkout@v4

      # 1. Resolve deps to the EXACT versions in Libraries.lock.json
      - name: Restore dependencies
        run: c4-cli restore

      # 2. Fail early if the lock file is out of date vs Libraries.json
      - name: Verify dependencies are locked
        run: c4-cli check --dependencies

      # 3. Build the compiled library (this is the actual "compile" gate)
      - name: Build compiled library
        run: c4-cli library save-compiled --output ../../out/MyLib.compiled-library

      # 4. Pack a source archive for release
      - name: Pack source library
        run: c4-cli library pack --output ../../out/MyLib.library

      # 5. Publish artifacts so reviewers can download the build
      - uses: actions/upload-artifact@v4
        with:
          name: MyLib-build
          path: out/
```

What each step buys you:

| Step | Guarantees |
|------|-----------|
| `restore` + `check --dependencies` | the build uses the **locked** library versions; a drifted lock file fails the PR |
| `library save-compiled` | the code actually **compiles** on a clean machine, not just on the author's laptop |
| `library pack` | a reproducible **source archive** ready to attach to a release |
| `upload-artifact` | reviewers and the release job get the exact binaries built by CI |

---

## 5. Release automation on a tag

Semantic versioning is built into CODESYS 4's dependency model, so wire releases to Git tags:

```yaml
  release:
    needs: build
    if: startsWith(github.ref, 'refs/tags/v')
    runs-on: [self-hosted, codesys4]
    steps:
      - uses: actions/download-artifact@v4
        with: { name: MyLib-build, path: out }
      - name: Create GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          files: |
            out/MyLib.compiled-library
            out/MyLib.library
```

Flow:

```
 git tag v1.2.0  ──▶  push tag  ──▶  build job (compile + pack)  ──▶  release job
                                                                      attaches .compiled-library
                                                                      + .library to the GitHub Release
```

Now "cutting a release" of a PLC library is one `git tag` — the same muscle memory as any software project.

---

## 6. A boot-app pipeline for small machines

The article notes a second production-ready use case: **small device projects on Modbus TCP** (test benches, simple machines). `c4-cli bootapp compile` builds the boot application headless:

```yaml
  bootapp:
    runs-on: [self-hosted, codesys4]
    steps:
      - uses: actions/checkout@v4
      - run: c4-cli restore
      - run: c4-cli bootapp compile --output out/app.bootapp
      - uses: actions/upload-artifact@v4
        with: { name: bootapp, path: out/app.bootapp }
```

You get a versioned, CI-built boot application artifact — ready to load onto the controller — with a full audit trail of which commit produced it.

---

## 7. Behavioral testing on CODESYS: compile ≠ correct

`c4-cli library save-compiled` only proves the code **compiles**. It says nothing about whether an `FB_Motor` actually scales its setpoint. For that you need to **execute the code on a runtime and assert on its behavior** — the idea behind TcUnit, but TcUnit is bound to TwinCAT (`Tc2_*` libraries, ADS logging, a Beckhoff XAE runner). On CODESYS you reproduce the same pattern with CODESYS-native pieces — and, crucially, **no hardware**, because CODESYS 4 supports virtual runtimes (`Virtual Control for Linux SL`).

### The CODESYS-native test stack

1. **Assertion FB in plain ST** — a tiny xUnit-style block, no vendor libraries, so it's portable across CODESYS/Automation Builder.
2. **A test-runner POU** that exercises your code and records pass/fail.
3. **A runtime to execute on** — `Virtual Control for Linux SL` in a container on the CI runner. No PLC hardware.
4. **Result export** — the runtime writes a **JUnit XML** to disk via the CAA File library; the CI reads it and turns it into a pass/fail gate.

### Minimal ST assertion block

```pascal
FUNCTION_BLOCK FB_Assert
VAR
    nTotal  : UDINT;
    nPassed : UDINT;
    nFailed : UDINT;
    sReport : STRING(2000);   // accumulated JUnit <testcase> lines
END_VAR

METHOD AreEqualInt : BOOL
VAR_INPUT
    sName    : STRING;
    expected : DINT;
    actual   : DINT;
END_VAR
nTotal := nTotal + 1;
IF expected = actual THEN
    nPassed := nPassed + 1;
    sReport := CONCAT(sReport,
        CONCAT('  <testcase name="', CONCAT(sName, '"/>$N')));
ELSE
    nFailed := nFailed + 1;
    sReport := CONCAT(sReport, CONCAT('  <testcase name="', CONCAT(sName,
        CONCAT('"><failure>expected=', CONCAT(DINT_TO_STRING(expected),
        CONCAT(' actual=', CONCAT(DINT_TO_STRING(actual),
        '</failure></testcase>$N')))))));
END_IF
```

### A test-runner POU (runs once on cold start)

```pascal
PROGRAM PRG_TestRunner
VAR
    Assert     : FB_Assert;
    Writer     : FB_JUnitWriter;
    fbMotor    : FB_Motor;
    xTestsDone : BOOL;
END_VAR

IF NOT xTestsDone THEN
    // test 1: 50 % setpoint, enabled → raw output 500
    fbMotor(rSpeedSetpoint := 50, bEnable := TRUE);
    Assert.AreEqualInt('Motor_scales_50pct', 500, fbMotor.nRawOutput);

    // test 2: disabled → output forced to 0
    fbMotor(rSpeedSetpoint := 50, bEnable := FALSE);
    Assert.AreEqualInt('Motor_disabled_zero', 0, fbMotor.nRawOutput);

    xTestsDone := TRUE;
END_IF

// write the results file once the tests have run (async, see below)
Writer(xExecute := xTestsDone, sPath := '/data/results.xml',
       sBody := Assert.sReport, nTotal := Assert.nTotal, nFailed := Assert.nFailed);
```

### The one piece of glue: `FB_JUnitWriter`

Because CODESYS 4 1.0.0.0 has **no Test Manager**, the runtime itself must emit the result file — there's no `c4-cli` command to read PLC variables. CAA File does this, but its FBs are **asynchronous** (`xExecute`/`xDone` over several cycles), so the writer is a small state machine you write **once** — not a one-liner, but reusable across every project:

```pascal
FUNCTION_BLOCK FB_JUnitWriter
VAR_INPUT
    xExecute : BOOL;
    sPath    : STRING;        // '/data/results.xml'
    sBody    : STRING(2000);  // Assert.sReport
    nTotal   : UDINT;
    nFailed  : UDINT;
END_VAR
VAR_OUTPUT
    xDone  : BOOL;
    xError : BOOL;
END_VAR
VAR
    fbOpen  : FILE.Open;      // CAA File (CmpFileSys)
    fbPuts  : FILE.Puts;
    fbClose : FILE.Close;
    hFile   : CAA.HANDLE;
    eStep   : (IDLE, OPEN, HEADER, BODY, FOOTER, CLOSE, DONE);
    sLine   : STRING(2000);
END_VAR

CASE eStep OF
  IDLE:
    IF xExecute THEN eStep := OPEN; END_IF

  OPEN:                                   // create / overwrite the file
    fbOpen(xExecute := TRUE, sFileName := sPath, eFileMode := FILE.MODE.MWRITE);
    IF fbOpen.xDone THEN hFile := fbOpen.hFile; eStep := HEADER;
    ELSIF fbOpen.xError THEN xError := TRUE; eStep := DONE; END_IF

  HEADER:
    sLine := CONCAT('<testsuite tests="', CONCAT(UDINT_TO_STRING(nTotal),
             CONCAT('" failures="', CONCAT(UDINT_TO_STRING(nFailed), '">$N'))));
    fbPuts(xExecute := TRUE, hFile := hFile, sLine := sLine);
    IF fbPuts.xDone THEN fbPuts(xExecute := FALSE); eStep := BODY; END_IF

  BODY:
    fbPuts(xExecute := TRUE, hFile := hFile, sLine := sBody);
    IF fbPuts.xDone THEN fbPuts(xExecute := FALSE); eStep := FOOTER; END_IF

  FOOTER:
    fbPuts(xExecute := TRUE, hFile := hFile, sLine := '</testsuite>$N');
    IF fbPuts.xDone THEN fbPuts(xExecute := FALSE); eStep := CLOSE; END_IF

  CLOSE:
    fbClose(xExecute := TRUE, hFile := hFile);
    IF fbClose.xDone THEN xDone := TRUE; eStep := DONE; END_IF
END_CASE
```

A few honest notes: the `FILE.*` blocks are CAA File (`CmpFileSys`) — on some Automation Builder/CODESYS targets the equivalent is `SysFile`; on `Virtual Control for Linux SL` CAA File is available. `/data/...` must be a path the runtime can see (the mapped container volume, matching the `-v .../data:/data` mount in the Actions job). `STRING` is bounded (2000 here), so for large suites write incrementally after each test instead of buffering everything.

### Runtime-in-CI flow

```
 c4-cli bootapp compile ─▶ start Virtual Control (container) ─▶ load + COLD reset
 (test runner = active app)                                        │ test task runs once
                                                                   ▼
                                       ST assertions write JUnit  /data/results.xml  (CAA File)
                                                                   │
                     CI reads results.xml ─▶ GitHub Actions pass/fail ─▶ gate the PR
```

### The GitHub Actions job

```yaml
  behavioral-test:
    runs-on: [self-hosted, codesys4]
    steps:
      - uses: actions/checkout@v4
      - run: c4-cli restore

      # build the boot app whose active application is PRG_TestRunner
      - name: Compile test boot app
        run: c4-cli bootapp compile --output out/tests.bootapp

      # spin up a virtual CODESYS controller — no hardware
      - name: Start Virtual Control for Linux SL
        run: docker run -d --name vctl -v ${{ github.workspace }}/data:/data
             codesys/virtual-control-linux-sl:latest

      # deploy and cold-start so the test task executes once
      - name: Deploy & run tests
        run: |
          c4-cli controller login  --target vctl
          c4-cli controller reset  --target vctl   # cold start → tests run, results.xml written
          c4-cli controller logout --target vctl

      - name: Wait for results file
        run: ./scripts/wait-for-file.sh data/results.xml 60

      - name: Publish test results (gates the PR)
        uses: EnricoMi/publish-unit-test-result-action@v2
        with:
          files: data/results.xml

      - name: Stop controller
        if: always()
        run: docker rm -f vctl
```

> The container image name is illustrative — CODESYS ships `Virtual Control for Linux SL`, which you package as the runner's test runtime. `c4-cli` already provides `controller login/logout` and `reset`, so the deploy-and-run step is native.

### Getting the JUnit XML out as a pipeline drop

The runtime writes `results.xml` *inside the container*. To use it, you need it on the runner filesystem and then published. The data path:

```
 ST (FB_JUnitWriter) ─▶ /data/results.xml   (inside the container)
          │  volume mount  -v $WORKSPACE/data:/data
          ▼
 $WORKSPACE/data/results.xml   (on the runner)  ─▶  artifact "drop" + test report
```

With the `-v .../data:/data` mount above, the file appears on the runner by itself — no copy needed. Without a mount, pull it out with `docker cp`:

```yaml
      # fallback when not using a volume mount
      - name: Copy results out of the container
        if: always()
        run: |
          mkdir -p data
          docker cp vctl:/data/results.xml data/results.xml

      # the DROP: a downloadable artifact on the run page
      - name: Upload JUnit as artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-results
          path: data/results.xml
```

Two things matter here:

- **`if: always()`** on both the copy and the uploads — you want the results *especially* when tests fail, otherwise the drop never gets published.
- **Timing** — the runtime runs asynchronously, so don't read the file immediately. `wait-for-file.sh` polls until it exists and is non-empty (with a timeout); alternatively have `FB_JUnitWriter` also write a `done.flag` sentinel and wait on that.

On **Azure DevOps** the same two outputs are `PublishTestResults@2` (the gate/report) and `PublishPipelineArtifact@1` (the actual "drop"):

```yaml
  - script: docker cp vctl:/data/results.xml $(Build.ArtifactStagingDirectory)/results.xml
    displayName: Collect JUnit
    condition: always()
  - task: PublishTestResults@2
    condition: always()
    inputs:
      testResultsFormat: 'JUnit'
      testResultsFiles: '$(Build.ArtifactStagingDirectory)/results.xml'
  - task: PublishPipelineArtifact@1
    condition: always()
    inputs:
      targetPath: '$(Build.ArtifactStagingDirectory)'
      artifact: 'drop'
```

So you end up with both surfaces: a **human-readable pass/fail report** that gates the PR, and a **downloadable `results.xml` drop** attached to the run for archiving or audit.

### Compile gate vs behavioral gate

| Gate | Tool | Proves |
|------|------|--------|
| **Compile** (§4) | `c4-cli library save-compiled` | the code builds on a clean machine |
| **Behavioral** (§7) | ST runner on `Virtual Control` + JUnit | the logic actually does the right thing |

Run both on every PR and you have the two gates software teams take for granted — adapted to CODESYS, with no hardware in the loop.

---

## 8. Where the honesty is: what CI can and can't do today

CI only proves what the tooling supports. CODESYS 4 1.0.0.0 is **intentionally limited**, so be clear-eyed:

| Want in your pipeline | Status in CODESYS 4 1.0.0.0 | What to do |
|-----------------------|------------------------------|-----------|
| Compile libraries (ST/LD) | ✅ native via `c4-cli` | the workflow in §4 |
| Deterministic deps | ✅ `Libraries.lock.json` | `restore` + `check` |
| Boot app for Modbus TCP machines | ✅ `bootapp compile` | §6 |
| **Automated unit tests** | ❌ no Test Manager yet | roll an ST runner on a virtual controller — §7 |
| **Static analysis** | ❌ not in 4 yet | CODESYS 3, or lint the text files yourself |
| Online change / forcing / breakpoints | ❌ | keep **CODESYS 3** for commissioning |

So today CI/CD for CODESYS 4 is strongest for **library development and small Modbus machines** — exactly the two cases CODESYS Group ships as production-ready.

---

## 9. The hybrid pattern (what I'd actually run)

You don't have to choose. Write and test in CODESYS 3, build in the CODESYS 4 pipeline:

```
   CODESYS 3 (desktop)                 Git                 CODESYS 4 pipeline (CI)
   ──────────────────                  ───                 ───────────────────────
   author + Test Manager    commit     main       build   c4-cli restore / build /
   unit tests + static  ──────────▶  (text  ──────────▶   save-compiled / pack
   analysis locally                  files)               → artifact + release
```

- **Humans + rich tooling** (static analysis, commissioning) stay in CODESYS 3.
- **The machine** (reproducible compile, locked deps, release artifacts, and now **behavioral tests on a virtual controller** per §7) moves to the CODESYS 4 CLI.
- The **text format is the contract** between the two — both environments read the same library source.

> You no longer *have* to borrow CODESYS 3 just for tests: §7 shows a hardware-free behavioral gate running entirely on the CODESYS 4 side. Use CODESYS 3 for what 4 still lacks (static analysis, online commissioning), not for testing.

---

## 10. Takeaways

- CODESYS 4's real headline isn't the browser UI — it's that **PLC code finally behaves like software**: text files, locked dependencies, a CLI, and therefore CI/CD.
- A GitHub Actions pipeline on a self-hosted runner gives you: a **compile gate on every PR**, **reproducible builds** from a locked dependency set, and **one-tag releases** of `.compiled-library` artifacts.
- Be honest about the gaps — no static analysis in CODESYS 4 yet — but you *can* run **behavioral unit tests natively** on a virtual controller (§7); bridge the rest with a **hybrid CODESYS 3 + 4** workflow.
- Your IEC 61131-3 and CODESYS 3 skills carry over unchanged; what you add is the software-engineering layer around them.

The same discipline — *config/code as a versioned artifact behind an automated gate* — is exactly what substation engineering needs for IEC 61850 SCD files too. That's a story for another post.

---

*Credit: CODESYS 4 feature breakdown based on Simon Adamek's "CODESYS 4: The Web-Based IEC 61131-3 IDE."*
