// Keep Expo's environment loader out of component tests.
process.env.EXPO_NO_DOTENV = "1";

module.exports = {
  preset: "jest-expo",
  clearMocks: true,
  // The first native render loads and transforms React Native modules on demand.
  testTimeout: 60000,
};
