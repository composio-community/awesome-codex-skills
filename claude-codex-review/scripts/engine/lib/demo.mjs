// Deliberately imperfect, hand-written responses. No model calls.
const answers = [
    'There are 86 + 64 - 12 + 6 = 144 people. Five percent is 7.2, so eight spare badges are needed. Increase the order to 152 badges.',
    '150 badges cover the people but fall two short of the minimum with spares. The printer sells packs of 25. Six packs fail, so buy seven packs, or 175 badges.',
    'My first reply stopped at the required count. The pack constraint changes the order to 175. Check that 152 is the demand and 175 is the purchase quantity.',
    'The corrected result is seven packs. There will be 31 blanks after issuing 144 badges. Eight are required spares and 23 are extra due to pack size.'
];
export function demoReply(reviewer, pass) {
  return '[REVISE]\n' + answers[pass * 2 + Number(reviewer === 'claude')];
}
