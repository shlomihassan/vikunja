import {describe, it, expect} from 'vitest'
import {getNextWeekDate} from '@/helpers/time/getNextWeekDate'
import {MILLISECONDS_A_WEEK} from '@/constants/date'

describe('getNextWeekDate', () => {
	it('returns a date roughly one week (not one day) from now', () => {
		const now = new Date().getTime()
		const result = getNextWeekDate().getTime()
		const diff = result - now

		// Allow a small tolerance for test execution time
		expect(diff).toBeGreaterThan(MILLISECONDS_A_WEEK - 1000)
	})
})
