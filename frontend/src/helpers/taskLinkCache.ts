import {shallowRef} from 'vue'

import type {ITask} from '@/modelTypes/ITask'

const cache = new Map<number, Promise<ITask>>()

// Bumped on every eviction so already-mounted pills refetch.
export const taskLinkCacheVersion = shallowRef(0)

function isPermanentError(e: unknown): boolean {
	const status = (e as {response?: {status?: number}})?.response?.status
	return status === 403 || status === 404
}

// The loader is passed in to keep this a leaf module: services/task.ts invalidates
// through here, so importing it would create a module cycle.
//
// One request per task id shared by all pills. 403/404 stay cached (pill degrades to a
// plain link); other failures are evicted so a later mount can retry.
export function fetchTaskForLink(id: number, load: (id: number) => Promise<ITask>): Promise<ITask> {
	const cached = cache.get(id)
	if (cached) {
		return cached
	}

	const promise = load(id)
	promise.catch(e => {
		if (!isPermanentError(e)) {
			cache.delete(id)
		}
	})
	cache.set(id, promise)
	return promise
}

export function clearTaskLinkCache() {
	cache.clear()
	taskLinkCacheVersion.value++
}

export function invalidateTaskLink(id: number) {
	cache.delete(id)
	taskLinkCacheVersion.value++
}
