# init-13252

## Working with Paja

Paja builds changes here from GitHub issues labelled `factory`: an agent writes the change, Vasara runs the commands in `.paja/checks`, and independent reviewer agents decide whether it lands.

Run the project's checks (listed in `.paja/checks`) before saying a change is done.

Rules for agents:

- Keep changes small: one concern per pull request, and only what the issue asks for.
- A change that fixes a failing test must not edit that test. Do not change `.paja/` or `.github/` to make a change pass.
- Never commit secrets, private links or personal details.
- Errors you add say what to do next.
- If the issue leaves a decision only a person can make, ask instead of guessing.

### Design rules

1. **One owner per decision.** A file format, a wire shape, a tool's output or a policy number is known to one module.
2. **An interface is narrower than what it hides.** Keep things private unless a caller needs them.
3. **Decisions don't depend on mechanisms.** Code that decides takes and returns data; processes, files, network, clock and environment stay at the edge. No module cycles.
4. **Outside data is parsed once, at the edge.** It becomes typed values where it enters; a closed set is an enum, not a string.
5. **State is named.** Stages are named states and transitions, not flags and mutable locals in one long function.
6. **Units stay small enough to hold in the head.** Functions, parameter lists and files keep their budgets (`.paja/structure` and the linter's limits); split by responsibility, and values that travel together become one type.
7. **An abstraction pays for itself.** An interface needs a second implementation, a volatile dependency or a decision to hide; no pass-through layers.
8. **Make room first.** Reshape with behaviour unchanged, then change; never add to a unit already over its budget.
9. **What a machine can check, a machine checks.** Mechanical rules live in `.paja/structure` or the linter; never suppress a check to pass it.
10. **Tests go through the interface.** Test the public surface, decisions without the world, and the wiring end to end.

Code already here that breaks a rule is not a reason to break it again.
