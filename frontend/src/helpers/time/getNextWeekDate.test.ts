import {describe, it, expect} from 'vitest'
import {getNextWeekDate} from './getNextWeekDate'
import {MILLISECONDS_A_DAY} from '@/constants/date'

describe('getNextWeekDate', () => {
	it('returns a date that is a full week (7 days) from now, not just one day', () => {
		const now = Date.now()
		const nextWeek = getNextWeekDate().getTime()

		const diff = nextWeek - now

		// Regression test for https://github.com/.../issues/19
		// "Upcoming Tasks" opened from the menu (no query params) uses this
		// function as the default upper bound of the date range. If it only
		// adds one day instead of seven, the "Upcoming Tasks" view will show
		// almost nothing because most upcoming tasks fall outside the
		// (accidentally) one-day window.
		expect(diff).toBeGreaterThan(6 * MILLISECONDS_A_DAY)
		expect(diff).toBeLessThanOrEqual(7 * MILLISECONDS_A_DAY + 1000) // small tolerance for test execution time
	})
})
