# Communication Context and Original Result Evidence

- Path: `ctx/docs/code/context/communication-result.md`
- Changed: `20261020`

S5.2 implements two synchronous Direct functions in existing Rules, without imports,
dependencies, authority state or effects. [Contracts](../contracts.md) and canonical
root types own the public surface; this document specifies its exact supplied facts.
The upstream pinned Wire/browser/security specifications own protocol semantics.
S5.2 is independently ACCEPTED within the agreed pde-wire surface; library tests are not Gate/Desk/Office or operational conformance.

## Communication Transport Facts

`checkCommunicationContext({message,context})` returns undefined or a safe Wire error.
`message` must be the actual Codec-qualified cv:1 product. A matching JavaScript type
cannot prove Codec provenance. The host authenticates delivery before comparison.
No JSON parsing, signature checking, CSRF, frame registration or connection mutation occurs.

HTTP facts are exactly `{mode:'http',path,source,endpoint,connection,account,office,
desk,expectedKind,expected}`. path is sse/post/response. source/endpoint are the actual
peer/receiver roles in the fixed table. `account,office,desk` are required canonical
UUIDs: before attachment/channel identity they are host-selected intended scope, not
proof of an attachment or Desk identity. The first office.connected uses exactly
connection:null; it accepts the fresh canonical label but does not install it.
Every other HTTP handler requires its host-owned live non-null connection, even when
the schema omits a connection echo. Null never matches a live value.

Frame facts are exactly `{mode:'frame',path:'message',origin,expectedOrigin,source,
expectedSource,channel,peer,phase,desk,account,office,endpoint,expectedKind,expected}`.
source/expectedSource are actual object identity references (WindowProxy at a browser
host), compared with === without inspecting or serializing them. origin must equal
the host's configured expectedOrigin, and both must equal their canonical HTTPS
URL.origin exactly; no credentials/path/query/fragment/default port/opaque origins.
IPv6 tuple origins are supported. peer/endpoint are Office/Desk roles; channel is the
host's live nonce. phase is opening/ready/identified; these names are local handler
prerequisites, not wire fields, negotiated states or new protocol entities.
query is required inside expected only for identity query/reply, never a nullable
shared field. Channel replacement/navigation invalidation remains host-owned.

The readonly HttpCommunicationContext and FrameCommunicationContext unions encode
transport/path/direction/kind/expected prerequisites. No transport can substitute its
facts for another. expectedKind only narrows this fixed normative matrix; changing it
cannot authorize an otherwise illegal ingress route. All local records are closed
own enumerable data descriptors; missing/extra/accessor/symbol/custom prototypes
reject without invoking getters/toJSON. Hostile Proxies are excluded as elsewhere.

## Complete Communication Matrix

All HTTP rows require live authenticated Human Session/account/Office context and
applicable same-origin/CSRF validation; response rows require their specific pending
request, not a successful status code. Frame rows require exact origin/source/current
channel and intended account/Office/Desk scope. Fields carried by each concrete schema
must exactly equal that handler's association and expected echoes.

| Kind | Transport/path | Source → receiver | Phase / exact expected |
| --- | --- | --- | --- |
| office.connected | HTTP/SSE | Gate → Office | Unbound connection:null; expected {} |
| office.attach | HTTP/POST | Office → Gate | Live connection; {request} |
| office.attached | HTTP/response | Gate → Office | Same attach; {request} |
| office.registry.query | HTTP/POST | Office → Gate | Authenticated account; {request} |
| office.registry | HTTP/response | Gate → Office | Same registry query; {request} |
| office.signout | HTTP/POST | Office → Gate | Existing association; {request} |
| office.signedout | HTTP/response | Gate → Office | Retained signout response context; {request} |
| channel.hello | frame/message | Office → Desk | opening; {} |
| channel.ready | frame/message | Desk → Office | opening; {} |
| channel.identity.query | frame/message | Office → Desk | ready/identified; {query} |
| channel.identity | frame/message | Desk → Office | ready/identified; {query}; exact expected Desk |
| gate.transit | HTTP/SSE | Gate → Office | Live association; {} |
| office.transit | HTTP/POST | Office → Gate | Live association; {} |
| channel.transit | frame/message | Either Office/Desk → other | identified; {} |
| gate.prepare | HTTP/SSE | Gate → Office | Frozen preparation |
| office.prepared | HTTP/POST | Office → Gate | Frozen preparation; nullable candidate is not selected session |
| gate.prepared | HTTP/response | Gate → Office | Frozen preparation plus {post:'office.prepared',status:'ready',session:Digest} |
| office.not-forwarded | HTTP/POST | Office → Gate | {invocation,route,requestHash} on live delivery; original exception uses checkResult |
| office.observation | HTTP/POST | Office → Gate | {invocation}; diagnostic metadata only |
| admin.request | HTTP/POST or frame/message | Office → responsible Gate or Desk | Frame identified; exact pending admin fields |
| admin.evidence | HTTP/response or frame/message | Responsible Gate or Desk → Office | Frame identified; exact pending admin fields |
| communication.unsupported | HTTP/SSE/POST/response or frame/message | Gate↔Office or Office↔Desk in those directions | Any frame phase; {layer:'communication'\|'logical'}; diagnostic only |

The profile leaves endpoint URL selection to hosts. This bounded API selects direct
HTTP responses for attached/registry/signedout/admin.evidence, consistent with POST
correlation; it does not introduce unsolicited SSE response variants. Diagnostics
have no universally mandated direction, so only the listed authenticated transport
pairs are admitted. They never become endpoint evidence or execution rejection.
Office observation is Office-authored metadata, never a signed Desk result.

`FrozenPreparation = {invocation,route:{office,attempt},authorization,startMs,timeoutMs}`.
All fields are required host facts. Route Office must equal the associated Office.
gate.prepare echoes all of them. office.prepared/gate.prepared carry no start/timeout
fields in the schema, so the owning frozen record preserves these without inventing
wire echoes. office.prepared ready may report a canonical nullable candidate; failed must have
null session (Codec qualifies status/reason shape). Its expected record does not
pretend Gate already knows the Office channel candidate: a mismatch with Gate
state requires the host to decide reuse versus existing-relationship handshake.
No candidate, including null, satisfies a selected-session prerequisite or grants
readiness/dispatch by itself.
gate.prepared requires the pending POST to have been ready and matches its concrete
selected non-null session; a failed POST has no success-response context. Gate's
session selection may require a separate completed handshake before this handler.
Fresh gateMs is structurally qualified; S6/host clock/deadline validity remains deferred.
Reconnect invalidates pending preparation; hosts cannot transfer it to a new label.

Admin expected is `{action,authorization,operation}` plus targetOffice only for
reassociate, grants only for set-grants. Target Office is a UUID and Grants are an
exact unique Code array, preserving order rather than silently sorting. Requests
match expectedAuthorization; evidence matches authorization/action/operation/endpoint.
remove-gate/reassociate belong to Gate, remove-desk/set-grants to Desk. Evidence
schemas omit targetOffice/grants: those remain in the original pending action;
the response cannot fabricate an echo absent from the schema. Person authentication,
current endpoint authorization and action invalidation remain endpoint-owned. No
Gate–Desk session or Office origin grants administration authority.

Transit checks only outer association/channel/connection. It preserves opaque JWS
without parsing, re-signing, replacing or interpreting Resource data. The host runs
Security and the applicable Logical Rules on the unchanged inner bytes and compares
that verified tuple/session/route to the same authenticated delivery. A successful
outer check alone cannot prove that inner and outer bindings agree.

## Immutable Dispatch and Current Result Delivery

`checkResult({result,attempt,delivery})` accepts exactly two source variants:

- Desk: `{kind:'desk',record:VerifiedLogical}` from actual Security verification.
- Office: `{kind:'office',message:OfficeNotForwarded,connection,office}` from actual
  Codec and authenticated original-Office delivery. No fictitious Office key exists.

`OriginalDispatchAttempt` is exactly `{gate,account,desk,authorization,session,
sessionMode,deskKey,invocation,route,requestHash,connection}`. deskKey is the original
pinned Desk thumbprint; requestHash hashes the exact signed original Invocation.
route contains exactly office/attempt. connection is the original authenticated
connection label, retained unchanged even after reconnect. No current Mount is input.
The host must capture this record from the one actual dispatch, not reconstruct it
from returned identifiers, a new Snapshot, a new authorization or a lost replay window.

`AuthenticatedResultDelivery` is exactly `{account,office,desk,connection,association}`.
account/Office/Desk/current connection are actual current authenticated host facts.
association is either `{kind:'original'}` (current connection must equal original),
or `{kind:'reattached',originalConnection}` (current differs, retained original matches).
The latter denotes host-proven authenticated reattachment of the same original
Office/account; it is not an inbound DTO assertion or identity discovered from labels.
It never permits a replacement Office after reassociation. Merely knowing both
connection labels cannot establish continuity. Source wrapper connection/Office and
Office payload connection must match the current delivery, not the old label.
No callback, continuity registry or state owner is added to Wire.

| Source | Required exact original evidence | Return / replay |
| --- | --- | --- |
| Desk invocation.result | Original Desk signer key; Gate/account/Desk; authorization/session; Invocation; requestHash; both route fields; canonical seq, nonzero for new/continue Desk | Frozen {message,signer:'desk',domain:'protocol'}; host reserves original Desk protocol window separately |
| Office office.not-forwarded | Original source-owned Office/account; Invocation/hash/both route fields; current authenticated delivery and original or host-proven reattached connection association | Frozen {message,signer:null,domain:null}; no endpoint sequence consumed |

message is the exact qualified original object, with Resource data untouched.
Success requires data and Desk-owned success evidence: origin desk or a Desk-attributed
resource report under the Desk signature. This deliberately rejects the structural
unsigned example's Gate-origin success, while accepting the signed normative vector's
Resource-origin read with effects:none. execution-error allows possible/confirmed/
unknown effects, or none only with explicit Desk origin. not-executed requires Desk
origin and none. unknown-outcome cannot claim none. Codec already qualified complete
shape/data; Rules only checks these necessary evidence relations and context.
None of these returns computes a public Tool Outcome or proves source honesty.

Original-route results remain comparable after reassociation/Mount deletion/session
replacement using only the retained frozen attempt, key and original window. Requests,
Snapshots and Acceptance cannot enter checkResult. General-session checks are not
called here and no successful return restores their capability. Gate independently
checks account existence (deletion rejects even results), original deadline, actual
prior dispatch, retained keys/window, admissibility, contradictions and invalidation
under its serialized state boundary. Losing original key/window/request binding means
Unknown Outcome, not reconstruction. No clock or current-Mount lookup occurs here.

Office non-forwarding attribution additionally requires Gate's actual prior dispatch,
trustworthy functioning Office, terminal decision serialized against its sole forward,
and absence of conflicting credible evidence. Authentication/correlation alone cannot
prove those facts against a compromised Office. Timeout, 2xx, missing answer/Observation
and readiness never establish Not Executed. Ambiguous/conflicting evidence stays
unknown/contradictory at the host; there is no resend, recovery, history or late-result API.

## Errors, Ordering and Deferred Gates

Unknown Communication kind/version yields UNSUPPORTED. Invalid trusted local DTO or
missing descriptors/prerequisites yields INVALID_INPUT; canonical sequence errors
remain MALFORMED. Valid-shaped but different original/context/delivery values yield
CONTEXT_MISMATCH. Ordinary Error carries only code and fixed `Wire rules: CODE`,
without identifiers, JWS, Resource data, native messages/causes or partial output.

Ingress ordering is actual Codec → Communication comparison → host decision; or
Security → original Result comparison → host-selected original replay reservation →
serialized host handling. Office assertions bypass endpoint signatures/replay only,
never transport authentication or source policy. Invalid context consumes no replay.
Tests use actual package Codec/Security/DI and test-host counters, not real transport.

S6.1 compareSnapshot and S6.2 timing are implemented and independently ACCEPTED within their numerical/comparison scope. HTTP/CSRF/Person authentication, Window/SSE lifecycle, current Grants/Permissions, dispatch/forward guards, retained-state lifecycle, atomic replay and Outcome projection remain host integration work. No full
R03–R08, I06–I09, B01–B06 or P01–P13 conformance follows from package tests.
