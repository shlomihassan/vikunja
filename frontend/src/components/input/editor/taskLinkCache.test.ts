import {describe, it, expect, beforeEach, vi} from 'vitest'

const get = vi.fn()
vi.mock('@/services/task', () => ({
	default: class {
		get = get
	},
}))

import {fetchTaskForLink, clearTaskLinkCache, invalidateTaskLink} from './taskLinkCache'

function httpError(status: number) {
	return Object.assign(new Error(`http ${status}`), {response: {status}})
}

describe('taskLinkCache', () => {
	beforeEach(() => {
		get.mockReset()
		clearTaskLinkCache()
	})

	it('fetches a task once for concurrent requests', async () => {
		get.mockResolvedValue({id: 1, title: 'a'})

		const [a, b] = await Promise.all([fetchTaskForLink(1), fetchTaskForLink(1)])

		expect(get).toHaveBeenCalledTimes(1)
		expect(a).toBe(b)
	})

	it('fetches different ids separately', async () => {
		get.mockImplementation(async (model: {id: number}) => ({id: model.id}))

		await fetchTaskForLink(1)
		await fetchTaskForLink(2)

		expect(get).toHaveBeenCalledTimes(2)
	})

	it('caches 403/404 failures so pills do not retry', async () => {
		get.mockRejectedValue(httpError(404))

		await expect(fetchTaskForLink(1)).rejects.toThrow()
		await expect(fetchTaskForLink(1)).rejects.toThrow()

		expect(get).toHaveBeenCalledTimes(1)
	})

	it('does not cache transient failures', async () => {
		get.mockRejectedValueOnce(new Error('network'))
		get.mockResolvedValueOnce({id: 1, title: 'a'})

		await expect(fetchTaskForLink(1)).rejects.toThrow()
		await expect(fetchTaskForLink(1)).resolves.toEqual({id: 1, title: 'a'})

		expect(get).toHaveBeenCalledTimes(2)
	})

	it('refetches after invalidation', async () => {
		get.mockResolvedValue({id: 1, title: 'a'})

		await fetchTaskForLink(1)
		invalidateTaskLink(1)
		await fetchTaskForLink(1)

		expect(get).toHaveBeenCalledTimes(2)
	})

	it('invalidating an unknown id is a no-op', async () => {
		get.mockResolvedValue({id: 1, title: 'a'})

		invalidateTaskLink(999)
		await fetchTaskForLink(1)
		await fetchTaskForLink(1)

		expect(get).toHaveBeenCalledTimes(1)
	})
})
