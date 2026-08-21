import {describe, it, expect} from 'vitest'

import {getNextWeekDate} from './getNextWeekDate'
import {MILLISECONDS_A_WEEK} from '@/constants/date'

describe('getNextWeekDate', () => {
	it('returns a date one full week from now, not one day', () => {
		const now = Date.now()
		const nextWeek = getNextWeekDate()

		// Allow a small tolerance for test execution time.
		expect(nextWeek.getTime() - now).toBeGreaterThan(MILLISECONDS_A_WEEK - 1000)
		expect(nextWeek.getTime() - now).toBeLessThanOrEqual(MILLISECONDS_A_WEEK + 1000)
	})
})
