# Domain and Authority Boundaries

- Path: `ctx/docs/product/domain.md`
- Changed: `20261019`

These are reading aids for upstream concepts, not independent definitions. Consult [source authority](../architecture/sources.md) for normative owners.

| Term | Boundary relevant to this package |
| --- | --- |
| Person | Human authority over the personal infrastructure and delegated capabilities. |
| Operator | External caller authorized by Gate; not automatically the Person. |
| Gate / Desk / Office | Logical participants; Office remains the mandatory mediator. |
| Desk Mount | Authorized relationship; not a transport connection or iframe. |
| Grants / Operator Permissions | Desk-controlled Resource scope / Gate-controlled Operator access; neither inferred from a signature alone. |
| Trust Context | Persistent relationship applicability, including its authorization fingerprint; distinct from a session. |
| Secure Session | Temporary authenticated exchange with replay and timing state. |
| Transport Connection | Replaceable delivery facility; does not restore authority or message history. |
| Delivery Context / Trust Context | Routing association / authenticated logical applicability; both require their own checks. |
| Invocation | One correlated attempt, not an idempotency key or permission to retry. |
| Snapshot / Definition | Complete current granted surface / full Desk-owned Operation contract. |
| Payload / Observation Metadata | Resource arguments/results / bounded diagnostic evidence with source and certainty. |

Signature validity does not establish execution, current Grants or correct runtime state. Timeouts, HTTP success and absent observations do not prove nonexecution. Independent endpoint deletion, retained approval continuity and bounded original-route result handling must be evaluated under their specific protocol rules rather than a generic current-Mount shortcut.
