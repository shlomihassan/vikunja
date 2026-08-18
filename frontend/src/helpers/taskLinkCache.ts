import {shallowRef} from 'vue'

import type {ITask} from '@/modelTypes/ITask'

const cache = new Map<number, Promise<ITask>>()

// Bumped on eviction: mounted pills refetch, keeping the stale task visible meanwhile.
export const taskLinkCacheVersion = shallowRef(0)

// Bumped when the authenticated identity changes: pills must drop what they show.
export const taskLinkIdentityVersion = shallowRef(0)

export function getCachedTaskLink(id: number): Promise<ITask> | undefined {
	return cache.get(id)
}

export function setCachedTaskLink(id: number, task: Promise<ITask>) {
	cache.set(id, task)
}

// Takes the promise so a late rejection cannot evict a newer entry for the same id.
export function deleteCachedTaskLink(id: number, task: Promise<ITask>) {
	if (cache.get(id) === task) {
		cache.delete(id)
	}
}

export function invalidateTaskLink(id: number) {
	cache.delete(id)
	taskLinkCacheVersion.value++
}

export function clearTaskLinkCache() {
	cache.clear()
	taskLinkIdentityVersion.value++
}
