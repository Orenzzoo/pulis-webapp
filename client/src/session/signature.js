export const MAX_SIGNATURE_LENGTH = 524288 // 512 KB, matches 015_user_signatures.sql
const PNG_DATA_URL_PREFIX = 'data:image/png;base64,'

export function isValidSignatureDataUrl(value) {
  return (
    typeof value === 'string' &&
    value.startsWith(PNG_DATA_URL_PREFIX) &&
    value.length > PNG_DATA_URL_PREFIX.length &&
    value.length <= MAX_SIGNATURE_LENGTH
  )
}
