const DEFAULT_API_BASE = 'https://lrp-revenue-api.onrender.com/api/v1'

export const appConfig = {
  /** Primary Nest API — production Render service */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE,
  appName: import.meta.env.VITE_APP_NAME ?? 'LRP Revenue Intelligence',
  whatsappHandoffUrl:
    import.meta.env.VITE_WHATSAPP_HANDOFF_URL ?? 'https://wa.me/2348000000000',
  whatsappDisplayName:
    import.meta.env.VITE_WHATSAPP_DISPLAY_NAME ?? 'LRP Revenue Support',
  defaultAgencyId:
    import.meta.env.VITE_DEFAULT_AGENCY_ID ??
    '00000000-0000-4000-8000-000000000001',
}
