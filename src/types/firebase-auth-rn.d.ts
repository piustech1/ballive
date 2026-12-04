// `getReactNativePersistence` is only declared in @firebase/auth's React Native
// type build (dist/rn/index.rn.d.ts), reached via the package's "react-native"
// export condition. The project's tsconfig uses classic Node module resolution
// (inherited from expo/tsconfig.base), which ignores export conditions entirely,
// so tsc never sees it even though Metro resolves the real implementation fine
// at runtime via @firebase/auth's package.json "react-native" field. This
// augmentation only adds the missing type — it changes no runtime behavior.
import type { Persistence } from '@firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: unknown): Persistence;
}
