/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GA_MEASUREMENT_ID?: string
  readonly TAURI_ENV_PLATFORM?: string
  readonly TAURI_ENV_ARCH?: string
  readonly TAURI_ENV_FAMILY?: string
  readonly TAURI_ENV_DEBUG?: string
}
