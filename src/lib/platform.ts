/** True when this bundle was started by `tauri dev` or `tauri build`. */
export function isDesktop(): boolean {
  return Boolean(import.meta.env.TAURI_ENV_PLATFORM)
}
