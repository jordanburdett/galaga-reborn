import { describe, it, expect } from 'vitest'

/**
 * isTouchDevice checks two signals: 'ontouchstart' in window, and navigator.maxTouchPoints > 0.
 * In jsdom, 'ontouchstart' is always present on window, so isTouchDevice() always returns true.
 * We test the logic via an inline replica using controlled inputs, and verify the real
 * function returns a boolean.
 */

// Replicate the logic for unit testing with controlled inputs
function isTouchDeviceWith(
  hasOntouchstart: boolean,
  maxTouchPoints: number,
): boolean {
  return hasOntouchstart || maxTouchPoints > 0
}

describe('isTouchDevice logic', () => {
  it('returns true when ontouchstart is present', () => {
    expect(isTouchDeviceWith(true, 0)).toBe(true)
  })

  it('returns true when maxTouchPoints > 0', () => {
    expect(isTouchDeviceWith(false, 1)).toBe(true)
  })

  it('returns true when both signals are present', () => {
    expect(isTouchDeviceWith(true, 5)).toBe(true)
  })

  it('returns false when no touch signals present', () => {
    expect(isTouchDeviceWith(false, 0)).toBe(false)
  })

  it('returns false when maxTouchPoints is exactly 0', () => {
    expect(isTouchDeviceWith(false, 0)).toBe(false)
  })

  it('returns true when maxTouchPoints is 1 (boundary)', () => {
    expect(isTouchDeviceWith(false, 1)).toBe(true)
  })
})

describe('isTouchDevice real function', () => {
  it('returns a boolean', async () => {
    const { isTouchDevice } = await import('../utils/device.ts')
    expect(typeof isTouchDevice()).toBe('boolean')
  })

  it('returns true in jsdom (jsdom always has ontouchstart on window)', async () => {
    // jsdom exposes 'ontouchstart' in window === true by default
    expect('ontouchstart' in window).toBe(true)
    const { isTouchDevice } = await import('../utils/device.ts')
    expect(isTouchDevice()).toBe(true)
  })
})
