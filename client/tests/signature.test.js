import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidSignatureDataUrl, MAX_SIGNATURE_LENGTH } from '../src/session/signature.js'

test('isValidSignatureDataUrl accepts PNG data URLs within size limit and rejects everything else', () => {
  const valid = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  assert.equal(isValidSignatureDataUrl(valid), true)
  assert.equal(isValidSignatureDataUrl('data:image/png;base64,'), false)
  assert.equal(isValidSignatureDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false)
  assert.equal(isValidSignatureDataUrl('https://example.com/sig.png'), false)
  assert.equal(isValidSignatureDataUrl(''), false)
  assert.equal(isValidSignatureDataUrl(null), false)
  assert.equal(
    isValidSignatureDataUrl(`data:image/png;base64,${'A'.repeat(MAX_SIGNATURE_LENGTH)}`),
    false,
  )
})
