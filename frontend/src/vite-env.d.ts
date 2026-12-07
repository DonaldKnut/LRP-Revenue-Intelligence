/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_APP_NAME: string
  readonly VITE_WHATSAPP_HANDOFF_URL: string
  readonly VITE_WHATSAPP_DISPLAY_NAME: string
  readonly VITE_DEFAULT_AGENCY_ID: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
