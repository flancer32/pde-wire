import {examples, digest} from './Fixtures.mjs';
export const logicalKinds = ['session.hello', 'session.challenge', 'session.confirm', 'trust.acceptance'];
export const helloMatrix = () => {
    const cases = [];
    for (const mode of ['new', 'continue', 'existing']) {
        for (const establishment of [null, digest]) for (const priorAuthorization of [null, digest]) for (const deskKey of [null, digest]) {
            cases.push({...examples['session.hello'], mode, establishment, priorAuthorization, deskKey});
        }
    }
    return cases;
};
export const logicalVariants = () => [
    ...logicalKinds.map(kind => structuredClone(examples[kind])),
    {...examples['session.hello'], mode: 'continue', deskKey: digest},
    {...examples['session.hello'], mode: 'continue', deskKey: digest, priorAuthorization: digest},
    {...examples['session.hello'], mode: 'existing', establishment: null, deskKey: digest, priorAuthorization: digest},
    ...[[], ['a'], ['a', 'a0', 'a_', 'aa', 'z'], ['a'.repeat(32), 'z']].flatMap(initialGrants =>
        ['0', '1', '9007199254740993', '18446744073709551615'].map(seq => ({...examples['trust.acceptance'], initialGrants, seq}))),
];

export const additionalLogicalKinds = ['snapshot.revision', 'snapshot.publish', 'snapshot.accepted',
    'invocation.request', 'invocation.result', 'relationship.status', 'gate.observation', 'desk.observation'];
export const allLogicalKinds = [...logicalKinds, ...additionalLogicalKinds];
