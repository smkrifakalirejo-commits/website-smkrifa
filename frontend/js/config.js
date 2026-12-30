/**
 * Konfigurasi Frontend Vercel -> Backend API Google Apps Script
 *
 * LANGKAH PENTING SEBELUM DEPLOY KE VERCEL:
 * 1. Deploy folder "vercel-version/backend-gas" di Google Apps Script sebagai Web App (Execute as: Me, Who has access: Anyone).
 * 2. Salin URL Web App yang berakhiran "/exec" lalu tempelkan ke GAS_API_URL di bawah ini.
 *    Contoh: 'https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxxxxxx/exec'
 */
window.SRG_CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbxusVRG3cyOF8IMCGOk_U884isMV1FnebidWCoAbehjkVYjL0uqemx8aWZOE_FRrTAM/exec'
};
