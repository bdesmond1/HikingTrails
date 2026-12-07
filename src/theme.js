export const colors = {
  primary: '#2E7D32', // forest green
  success: '#1A9E55',
  danger: '#D93B3B',
  star: '#F5A623', // star ratings
  muted: '#666666',
  border: '#DDDDDD',
  boxBorder: '#CCCCCC',
  background: '#FFFFFF',
  disabled: '#AAAAAA',
};

// "Updated 4 min ago" text for cached data
export function timeAgo(timestamp) {
  const mins = Math.round((Date.now() - timestamp) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} days ago`;
}
