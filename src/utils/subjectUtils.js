export const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];

export const SUBJECT_COLORS = {
  Physics: '#38BDF8',
  Chemistry: '#34D399',
  Mathematics: '#F472B6',
  General: '#A78BFA',
};

export const SUBJECT_DIM = {
  Physics: 'rgba(56,189,248,0.12)',
  Chemistry: 'rgba(52,211,153,0.12)',
  Mathematics: 'rgba(244,114,182,0.12)',
  General: 'rgba(167,139,250,0.12)',
};

export const getSubjectColor = (subject) =>
  SUBJECT_COLORS[subject] || 'var(--color-accent)';

export const getSubjectDim = (subject) =>
  SUBJECT_DIM[subject] || 'var(--color-accent-dim)';
