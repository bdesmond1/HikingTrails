export const colors = {
  primary: '#007AFF',
  up: '#1A9E55',
  down: '#D93B3B',
  muted: '#666666',
  border: '#DDDDDD',
  boxBorder: '#CCCCCC', // bordered boxes, as in the original weather app
  background: '#FFFFFF',
  disabled: '#AAAAAA',
};

export const formatMoney = n =>
  '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "Updated 4 min ago" text for cached data
export function timeAgo(timestamp) {
  const mins = Math.round((Date.now() - timestamp) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} days ago`;
}
