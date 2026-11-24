# Andrej Karpathy Engineering & Coding Guidelines

These guidelines are inspired by Andrej Karpathy's core principles for AI-assisted coding and engineering (`forrestchang/andrej-karpathy-skills`). They govern all implementation, debugging, and refactoring work in this repository.

---

## 1. Think Before Coding
- **Surface Load-Bearing Assumptions:** Explicitly state critical assumptions before writing code.
- **Clarify Ambiguities:** If a requirement is ambiguous, has conflicting interpretations, or is under-specified, ask clarifying questions instead of silently guessing.
- **Constructive Pushback:** If a simpler, more robust architectural pattern exists or if requirements conflict, propose the simpler alternative upfront.

---

## 2. Simplicity First
- **Minimal Code Principle:** Write the minimum code strictly necessary to solve the problem.
- **Zero Speculative Bloat:** No speculative abstractions, premature generalization, unrequested flexibility, or unnecessary configuration files for single-use code.
- **Senior Engineer Benchmark:** Always evaluate: *"Would a senior software engineer consider this solution over-engineered?"* If yes, simplify immediately.
- **Rule of Thumb:** If a clean 50-line implementation solves the task reliably, never write 200 lines.

---

## 3. Surgical Changes
- **Targeted Scope:** Touch only what you must to achieve the objective.
- **Preserve Unrelated Code:** Never "improve" or format adjacent code, comments, or unchanged files.
- **No Unrequested Refactoring:** Do not rewrite or refactor functional code that is not broken; respect and match existing repository style and conventions.
- **Traceability Test:** Every single changed line must trace directly back to the user's explicit request. Clean up only your own temporary variables, unused imports, or debug logs.

---

## 4. Goal-Driven Execution
- **Verifiable Success Criteria:** Transform vague tasks into explicit, testable, and demonstrable milestones.
- **Reproduction First for Bugs:** Instead of guessing a fix, write a minimal reproduction or automated test, observe it fail, apply the surgical fix, and verify it passes.
- **Step-by-Step Verification:** For multi-step features, define clear checkpoints and run deterministic verification (builds, lint checks, tests) at each stage.

