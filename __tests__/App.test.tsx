/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { saveUser } from '../src/storage/user';

// No network in tests: Nearby Trails gets an empty list
jest.mock('../src/api/trailApi', () => ({
  getNearbyTrails: jest.fn(() =>
    Promise.resolve({ data: [], savedAt: Date.now(), fromCache: false, stale: false }),
  ),
  getTrail: jest.fn(),
}));

const { act } = ReactTestRenderer;

let tree: ReactTestRenderer.ReactTestRenderer | null = null;

const renderApp = async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  // Let the saved-user lookup and first screen's effects finish
  await act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  });
  return tree!;
};

const allText = (root: ReactTestRenderer.ReactTestInstance) =>
  root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => ([] as unknown[]).concat(n.props.children))
    .filter(c => typeof c === 'string')
    .join(' | ');

beforeEach(() => AsyncStorage.clear());
afterEach(() => {
  if (tree) {
    const t = tree;
    act(() => t.unmount());
  }
  tree = null;
});

test('first launch shows onboarding', async () => {
  const app = await renderApp();
  expect(allText(app.root)).toContain('Welcome to HikeTrails');
});

test('a saved user goes straight to Nearby Trails', async () => {
  await saveUser({ firstName: 'Sam', lastName: 'Rivera', age: '28', experienceLevel: 'Beginner' });
  const app = await renderApp();
  const text = allText(app.root);
  expect(text).not.toContain('Welcome to HikeTrails');
  expect(text).toContain('Nearby Trails');
  expect(text).toContain('My Hikes');
  expect(text).toContain('Profile');
});
