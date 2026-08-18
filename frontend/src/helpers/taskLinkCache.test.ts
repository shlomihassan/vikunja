import {describe, it, expect, beforeEach} from 'vitest'

import type {ITask} from '@/modelTypes/ITask'
import {
	clearTaskLinkCache,
	deleteCachedTaskLink,
	getCachedTaskLink,
	invalidateTaskLink,
	setCachedTaskLink,
} from './taskLinkCache'

const task = (id: number) => Promise.resolve({id} as ITask)

describe('taskLinkCache', () => {
	beforeEach(() => {
		clearTaskLinkCache()
	})

	it('invalidates a single id, clears all of them', () => {
		setCachedTaskLink(1, task(1))
		setCachedTaskLink(2, task(2))

		invalidateTaskLink(1)
		expect(getCachedTaskLink(1)).toBeUndefined()
		expect(getCachedTaskLink(2)).toBeDefined()

		clearTaskLinkCache()
		expect(getCachedTaskLink(2)).toBeUndefined()
	})

	it('does not delete an entry that was replaced meanwhile', () => {
		const stale = task(1)
		const fresh = task(1)
		setCachedTaskLink(1, stale)
		setCachedTaskLink(1, fresh)

		deleteCachedTaskLink(1, stale)

		expect(getCachedTaskLink(1)).toBe(fresh)
	})
})
