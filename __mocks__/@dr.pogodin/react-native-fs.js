// Jest uses this instead of the native file system module.
// Files "exist" in an in-memory set so copy/delete can be checked.
const files = new Set();

module.exports = {
  DocumentDirectoryPath: '/app/Documents',
  mkdir: jest.fn(() => Promise.resolve()),
  copyFile: jest.fn((from, into) => {
    files.add(into);
    return Promise.resolve();
  }),
  exists: jest.fn(path => Promise.resolve(files.has(path))),
  unlink: jest.fn(path => {
    files.delete(path);
    return Promise.resolve();
  }),
  __files: files, // for tests
};
