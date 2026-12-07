// Jest uses this instead of the native geolocation module.
// Tests can override a function, e.g.
//   Geolocation.getCurrentPosition.mockImplementationOnce((ok, fail) => fail({ code: 1 }))
const Geolocation = {
  getCurrentPosition: jest.fn(success =>
    success({ coords: { latitude: 39.9727, longitude: -105.2831 } }),
  ),
  requestAuthorization: jest.fn(success => success && success()),
  setRNConfiguration: jest.fn(),
  watchPosition: jest.fn(() => 0),
  clearWatch: jest.fn(),
};

export default Geolocation;
