import {
  DocumentDirectoryPath,
  copyFile,
  exists,
  mkdir,
  unlink,
} from '@dr.pogodin/react-native-fs';
import { makeId } from './util';

/*
 * Hike photos.
 *
 * The camera and photo library give us a file in a temporary folder that the
 * phone can clear at any time, so on Save we copy it into the app's Documents
 * folder, which is kept until the app is deleted.
 *
 * We store a path *relative* to Documents (e.g. "hike-photos/123-abc.jpg"),
 * not the full path: on iOS the full path to Documents changes whenever the
 * app is reinstalled or rebuilt, which would break saved full paths.
 * Use photoUriFor() to turn the stored value into something <Image> can show.
 */

const PHOTO_FOLDER = 'hike-photos';

const absolutePath = relative => `${DocumentDirectoryPath}/${relative}`;

// Stored values that aren't ours to manage: full URIs or absolute paths
// (e.g. hikes saved before photos were copied).
const isExternal = stored => /^[a-z][a-z0-9+.-]*:\/\//i.test(stored) || stored.startsWith('/');

// ".jpg" from "file:///tmp/abc.JPG"; defaults to ".jpg"
function extensionOf(uri) {
  const match = /\.([a-z0-9]{2,5})(?:[?#].*)?$/i.exec(uri);
  return match ? `.${match[1].toLowerCase()}` : '.jpg';
}

/*
 * Copies a picked photo into permanent storage.
 * Resolves the value to store in HikeLog.photoUri.
 * If the copy fails, resolves the original URI so the hike can still be saved
 * (the photo just isn't guaranteed to last).
 */
export async function savePhoto(tempUri) {
  if (!tempUri) return null;
  const relative = `${PHOTO_FOLDER}/${makeId()}${extensionOf(tempUri)}`;
  try {
    await mkdir(absolutePath(PHOTO_FOLDER)); // no error if it already exists
    await copyFile(tempUri, absolutePath(relative));
    return relative;
  } catch (e) {
    console.log('Could not copy photo, keeping the original:', e.message);
    return tempUri;
  }
}

// Stored photoUri -> URI for <Image source={{ uri }} />, or null
export function photoUriFor(stored) {
  if (!stored) return null;
  if (isExternal(stored)) {
    return stored.startsWith('/') ? `file://${stored}` : stored;
  }
  return `file://${absolutePath(stored)}`;
}

// Removes a photo we copied. Ignores photos we don't own and missing files.
export async function deletePhoto(stored) {
  if (!stored || isExternal(stored)) return;
  try {
    const path = absolutePath(stored);
    if (await exists(path)) {
      await unlink(path);
    }
  } catch (e) {
    console.log('Could not delete photo:', e.message);
  }
}
