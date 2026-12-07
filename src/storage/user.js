import { readJson, writeJson, makeId } from './util';

// User: { userId, firstName, lastName, age, experienceLevel }
const USER_KEY = 'user';

// null until onboarding is finished
export function getUser() {
  return readJson(USER_KEY, null);
}

// Creates the user on first save; later saves keep the same userId.
export async function saveUser({ firstName, lastName, age, experienceLevel }) {
  const existing = await getUser();
  const user = {
    userId: existing?.userId || makeId(),
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    age: Number(age),
    experienceLevel,
  };
  await writeJson(USER_KEY, user);
  return user;
}
