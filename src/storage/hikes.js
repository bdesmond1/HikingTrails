import { readJson, writeJson, makeId } from './util';
import { savePhoto, deletePhoto } from './photos';

/*
 * HikeLog: {
 *   hikeId, trailId, trailName, hikeDate (ISO string), photoUri,
 *   userRating (1-5), listedDifficulty, difficultyMatch (DIFFICULTY_MATCH key), notes
 * }
 * photoUri is the stored photo path: show it with photoUri ? photoUriFor(photoUri)
 * from ./photos, not directly.
 */
const HIKES_KEY = 'hikes';

const newestFirst = (a, b) => new Date(b.hikeDate) - new Date(a.hikeDate);

// All logged hikes, most recent hike date first
export async function getHikes() {
  const hikes = await readJson(HIKES_KEY, []);
  return [...hikes].sort(newestFirst);
}

// `log.photoUri` is the picked photo's temporary URI; it's copied into
// permanent storage here.
export async function addHike(log) {
  const hikes = await getHikes();
  const photoUri = await savePhoto(log.photoUri);
  const hike = { ...log, photoUri, hikeId: makeId() };
  await writeJson(HIKES_KEY, [hike, ...hikes].sort(newestFirst));
  return hike;
}

export async function deleteHike(hikeId) {
  const hikes = await getHikes();
  const removed = hikes.find(h => h.hikeId === hikeId);
  const updated = hikes.filter(h => h.hikeId !== hikeId);
  await writeJson(HIKES_KEY, updated);
  if (removed) {
    await deletePhoto(removed.photoUri); // free the space it used
  }
  return updated;
}
