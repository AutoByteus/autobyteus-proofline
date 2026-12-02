// Names of a retrieved gene record are compared with the user's target ignoring case, dashes, spaces and punctuation:
// PD-L1 equals PDL1, her2 equals HER2.
export const compact = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const compactAll = (names) => [...new Set(names.map(compact).filter(Boolean))];
