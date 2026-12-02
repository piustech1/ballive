import * as FileSystem from 'expo-file-system';

const ONBOARDING_STORAGE_FILE = `${FileSystem.documentDirectory || ''}ballive_onboarding_v1.json`;

interface OnboardingPersistedState {
  hasCompletedOnboarding: boolean;
  completedAt?: number;
}

class OnboardingStorageService {
  private initialized = false;
  private initPromise: Promise<boolean> | null = null;
  private completed = false;

  /**
   * Initializes persisted first-launch onboarding status from device storage once per launch.
   */
  public async init(): Promise<boolean> {
    if (this.initialized) {
      return this.completed;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        if (FileSystem.documentDirectory) {
          const info = await FileSystem.getInfoAsync(ONBOARDING_STORAGE_FILE);
          if (info.exists) {
            const raw = await FileSystem.readAsStringAsync(ONBOARDING_STORAGE_FILE);
            if (raw) {
              const parsed = JSON.parse(raw) as Partial<OnboardingPersistedState>;
              this.completed = parsed?.hasCompletedOnboarding === true;
            }
          }
        }
      } catch {
        this.completed = false;
      } finally {
        this.initialized = true;
      }
      return this.completed;
    })();

    return this.initPromise;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public hasCompletedOnboarding(): boolean {
    return this.completed;
  }

  public async markCompleted(): Promise<void> {
    this.completed = true;
    this.initialized = true;
    const payload: OnboardingPersistedState = {
      hasCompletedOnboarding: true,
      completedAt: Date.now(),
    };
    try {
      if (FileSystem.documentDirectory) {
        await FileSystem.writeAsStringAsync(
          ONBOARDING_STORAGE_FILE,
          JSON.stringify(payload)
        );
      }
    } catch {
      // Non-fatal: in-memory flag already unlocked session transition cleanly.
    }
  }

  public async reset(): Promise<void> {
    this.completed = false;
    this.initialized = true;
    try {
      if (FileSystem.documentDirectory) {
        const info = await FileSystem.getInfoAsync(ONBOARDING_STORAGE_FILE);
        if (info.exists) {
          await FileSystem.deleteAsync(ONBOARDING_STORAGE_FILE, { idempotent: true });
        }
      }
    } catch {
      // ignore cleanup errors
    }
  }
}

export const OnboardingStorage = new OnboardingStorageService();
export default OnboardingStorage;
