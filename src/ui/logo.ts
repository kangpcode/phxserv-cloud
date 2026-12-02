/**
 * PhoeniXServ Cloud — dedicated brand mark.
 *
 * The mark combines a rising phoenix wing (three ascending feathers) with the
 * cloud platform silhouette, set on the cyan → indigo brand gradient. It is the
 * single source of truth for every panel surface (login, admin, client,
 * reseller, setup and status pages) and for the browser favicon.
 */
export const CLOUD_LOGO_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PhoeniXServ Cloud">
  <defs>
    <linearGradient id="phxMarkBg" x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
      <stop stop-color="#38bdf8" />
      <stop offset="0.52" stop-color="#2563eb" />
      <stop offset="1" stop-color="#7c3aed" />
    </linearGradient>
    <linearGradient id="phxMarkFeather" x1="20" y1="46" x2="48" y2="12" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff" />
      <stop offset="1" stop-color="#dbeafe" />
    </linearGradient>
    <linearGradient id="phxMarkCloud" x1="14" y1="38" x2="52" y2="52" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff" stop-opacity="0.34" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0.14" />
    </linearGradient>
  </defs>

  <rect width="64" height="64" rx="15" fill="url(#phxMarkBg)" />
  <circle cx="32" cy="29" r="21" fill="#ffffff" opacity="0.07" />
  <path d="M11 50c4.6 3.9 12.7 6 21 6s16.4-2.1 21-6" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2" stroke-linecap="round" />

  <!-- Rising phoenix feathers -->
  <path d="M28.6 43.4c-4.1-8.8-4.5-17.4-1.2-26.1 3.6 8.4 4.2 17.2 1.2 26.1z" fill="url(#phxMarkFeather)" />
  <path d="M31.6 43.6c-1.3-10.3 1.3-19.4 7.9-27 0.6 10-2.1 19.1-7.9 27z" fill="url(#phxMarkFeather)" opacity="0.94" />
  <path d="M34.7 43.4c2.3-8.5 7.6-15.3 15.2-19.9-2.6 8.4-7.8 15.2-15.2 19.9z" fill="url(#phxMarkFeather)" opacity="0.82" />
  <path d="M28.5 43.2c4.5 1.1 9 1.1 13.6-0.1" fill="none" stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round" opacity="0.9" />

  <!-- Cloud platform -->
  <path d="M18.8 48.4c-3.1 0-5.5-2.3-5.5-5.2 0-2.7 2.1-5 4.9-5.2 0.9-3 3.6-5.2 6.9-5.2 1.3 0 2.6 0.4 3.6 1 1.1-3.5 4.3-6 8.1-6 4.3 0 7.9 3.2 8.5 7.3h1.3c3.6 0 6.5 2.8 6.5 6.2 0 3.5-2.9 6.3-6.5 6.3H18.8z" fill="url(#phxMarkCloud)" stroke="#ffffff" stroke-opacity="0.62" stroke-width="1.4" stroke-linejoin="round" />
  <circle cx="45.6" cy="20.4" r="1.9" fill="#ffffff" opacity="0.92" />
  <circle cx="49.3" cy="15.9" r="1.1" fill="#ffffff" opacity="0.6" />
</svg>`

export const CLOUD_FAVICON = `data:image/svg+xml,${encodeURIComponent(CLOUD_LOGO_SVG)}`

export function cloudLogoMark(extraClass = ''): string {
  return `<span class="brand-logo ${extraClass}">${CLOUD_LOGO_SVG}</span>`
}
