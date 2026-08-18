import TaskService from '@/services/task'
import TaskModel from '@/models/task'
import type {ITask} from '@/modelTypes/ITask'

const cache = new Map<number, Promise<ITask>>()

function isPermanentError(e: unknown): boolean {
	const status = (e as {response?: {status?: number}})?.response?.status
	return status === 403 || status === 404
}

/**
 * Session-wide cache so every pill for the same task shares one request.
 * 403/404 stay cached (the pill degrades to a plain link); other failures
 * are evicted so a later mount can retry.
 */
export function fetchTaskForLink(id: number): Promise<ITask> {
	const cached = cache.get(id)
	if (cached) {
		return cached
	}

	const promise = new TaskService().get(new TaskModel({id}))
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
}

export function invalidateTaskLink(id: number) {
	cache.delete(id)
}
