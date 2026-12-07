import { readJson, writeJson, makeId } from './util';

/*
 * HikeLog: {
 *   hikeId, trailId, trailName, hikeDate (ISO string), photoUri,
 *   userRating (1-5), listedDifficulty, difficultyMatch (DIFFICULTY_MATCH key), notes
 * }
 */
const HIKES_KEY = 'hikes';

const newestFirst = (a, b) => new Date(b.hikeDate) - new Date(a.hikeDate);

// All logged hikes, most recent hike date first
export async function getHikes() {
  const hikes = await readJson(HIKES_KEY, []);
  return [...hikes].sort(newestFirst);
}

export async function addHike(log) {
  const hikes = await getHikes();
  const hike = { ...log, hikeId: makeId() };
  await writeJson(HIKES_KEY, [hike, ...hikes].sort(newestFirst));
  return hike;
}

export async function deleteHike(hikeId) {
  const hikes = await getHikes();
  const updated = hikes.filter(h => h.hikeId !== hikeId);
  await writeJson(HIKES_KEY, updated);
  return updated;
}
