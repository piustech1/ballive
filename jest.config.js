/** Jest configuration pinned to the Expo SDK 52 toolchain. */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
  // jest-expo covers Expo/RN packages; these two ship untranspiled ESM and are
  // used by the player, so they must go through babel as well.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|react-native-webview|lucide-react-native)',
  ],
  collectCoverageFrom: [
    'src/hooks/useFullscreenPlayback.ts',
    'src/services/fullscreenModeService.ts',
    'src/utils/playerViewport.ts',
    'src/components/player/LiveStreamPlayer.tsx',
  ],
};
