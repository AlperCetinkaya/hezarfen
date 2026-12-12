import { expect, it } from 'vitest'
import { chase } from '../src/render/chase'

it('F07 eases across north with the same time constant at different frame rates', () => {
  const from = chase(undefined, 6.2, false, 0, false)
  const first = chase(from, 6.5, false, 1 / 60, false)
  const second = chase(first, 6.5, false, 1 / 60, false)
  expect(first.yaw).toBeGreaterThan(6.2)
  expect(second.yaw).toBeLessThan(6.5)
  expect(second.yaw).toBeCloseTo(chase(from, 6.5, false, 1 / 30, false).yaw, 12)
  expect(chase(first, 6.5, false, 0, false)).toEqual(first)
  expect(chase(first, 6.5, false, 1 / 60, true).yaw).toBe(6.5)
})
