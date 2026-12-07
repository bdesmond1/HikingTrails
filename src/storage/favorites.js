import { readJson, writeJson } from './util';

// Favorites: [{ trailId, name, thumbnail, addedAt }]
const FAVORITES_KEY = 'favorites';

export function getFavorites() {
  return readJson(FAVORITES_KEY, []);
}

export async function isFavorite(trailId) {
  const list = await getFavorites();
  return list.some(f => f.trailId === trailId);
}

// Adds the trail if it isn't a favorite, removes it if it is.
// Returns { favorites, isFavorite } so the screen can update right away.
export async function toggleFavorite(trail) {
  const list = await getFavorites();
  const exists = list.some(f => f.trailId === trail.trailId);
  const favorites = exists
    ? list.filter(f => f.trailId !== trail.trailId)
    : [
        ...list,
        {
          trailId: trail.trailId,
          name: trail.name,
          thumbnail: trail.thumbnail,
          addedAt: Date.now(),
        },
      ];
  await writeJson(FAVORITES_KEY, favorites);
  return { favorites, isFavorite: !exists };
}
