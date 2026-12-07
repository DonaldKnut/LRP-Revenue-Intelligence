export const appConfig = {
  /** Nest API base — engineer sets VITE_API_BASE_URL when deploying */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1',
  appName: import.meta.env.VITE_APP_NAME ?? 'LRP Revenue Intelligence',
  whatsappHandoffUrl:
    import.meta.env.VITE_WHATSAPP_HANDOFF_URL ?? 'https://wa.me/2348000000000',
  whatsappDisplayName:
    import.meta.env.VITE_WHATSAPP_DISPLAY_NAME ?? 'LRP Revenue Support',
  defaultAgencyId:
    import.meta.env.VITE_DEFAULT_AGENCY_ID ??
    '00000000-0000-4000-8000-000000000001',
}
