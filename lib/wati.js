/**
 * WATI API helper — sends WhatsApp messages via WATI.
 * Docs: https://docs.wati.io
 *
 * All functions accept a branchConfig object: { wati_api_endpoint, wati_access_token }
 */

/**
 * Send a WATI template message to a phone number.
 * @param {Object} branchConfig - { wati_api_endpoint, wati_access_token }
 * @param {string} phone - E.164 format e.g. "+919876543210" (no spaces)
 * @param {string} templateName - Template name approved in WATI dashboard
 * @param {Array}  parameters   - Array of { name, value } objects for template variables
 */
export async function sendTemplate({ wati_api_endpoint, wati_access_token }, phone, templateName, parameters = []) {
  if (!wati_api_endpoint || !wati_access_token) {
    throw new Error('WATI not configured for this branch.')
  }

  const base = wati_api_endpoint.replace(/\/$/, '')
  // WATI phone format: strip the + prefix
  const waPhone = phone.replace(/^\+/, '').replace(/\s/g, '')

  const body = {
    template_name: templateName,
    broadcast_name: `reprise_${templateName}_${Date.now()}`,
    parameters: parameters.map(p => ({
      name: p.name,
      value: String(p.value),
    })),
  }

  const res = await fetch(`${base}/api/v1/sendTemplateMessage?whatsappNumber=${waPhone}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${wati_access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(`WATI error ${res.status}: ${data?.errors?.[0] || JSON.stringify(data)}`)
  }

  return data
}

/**
 * Send a plain text (session) message via WATI.
 * Only works within 24h of patient's last message to you.
 */
export async function sendText({ wati_api_endpoint, wati_access_token }, phone, message) {
  const base = wati_api_endpoint.replace(/\/$/, '')
  const waPhone = phone.replace(/^\+/, '').replace(/\s/g, '')

  const res = await fetch(`${base}/api/v1/sendSessionMessage/${waPhone}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${wati_access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messageText: message }),
    signal: AbortSignal.timeout(12000),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(`WATI text error ${res.status}: ${JSON.stringify(data)}`)
  }
  return data
}

/**
 * Download media from WATI using a media URL and access token.
 * Returns a Buffer of the image data.
 */
export async function downloadMedia(mediaId, { wati_api_endpoint, wati_access_token }) {
  const base = wati_api_endpoint.replace(/\/$/, '')
  const res = await fetch(`${base}/api/v1/getMedia?id=${mediaId}`, {
    headers: { Authorization: `Bearer ${wati_access_token}` },
    signal: AbortSignal.timeout(30000),
  })

  if (!res.ok) throw new Error(`Failed to download media: ${res.status}`)
  const buffer = await res.arrayBuffer()
  return Buffer.from(buffer)
}
