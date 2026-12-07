// Jest uses this instead of the native image picker.
// Default: returns one photo. Override per test with mockResolvedValueOnce.
module.exports = {
  launchCamera: jest.fn(() => Promise.resolve({ assets: [{ uri: 'file:///camera.jpg' }] })),
  launchImageLibrary: jest.fn(() => Promise.resolve({ assets: [{ uri: 'file:///library.jpg' }] })),
};
