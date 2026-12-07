// "Nov 20, 2026" in the user's locale. Accepts a Date or an ISO string.
export const formatHikeDate = date =>
  new Date(date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
