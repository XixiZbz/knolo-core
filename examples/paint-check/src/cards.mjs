// The host chooses which evidence each question needs before searching.
export const queries = {
  rule: 'contrast threshold',
  ink: 'timetable pigment',
  default: 'unselected departure',
  selected: 'highlighted departure',
  edge: 'platform advisory',
};

export const ids = Object.keys(queries);

export const questions = {
  default: ['rule', 'ink', 'default'],
  selected: ['rule', 'ink', 'selected'],
  edge: ['rule', 'edge'],
};
