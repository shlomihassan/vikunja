import type {ITask} from '@/modelTypes/ITask'
import TaskModel from '@/models/task'
import TaskService from '@/services/task'
import {deleteCachedTaskLink, getCachedTaskLink, setCachedTaskLink} from '@/helpers/taskLinkCache'

function isPermanentError(e: unknown): boolean {
	const status = (e as {response?: {status?: number}})?.response?.status
	return status === 403 || status === 404
}

// One request per task id shared by all pills. 403/404 stay cached (the pill degrades to a
// plain link); other failures are evicted so a later mount can retry.
export function fetchTaskForLink(id: number): Promise<ITask> {
	const cached = getCachedTaskLink(id)
	if (cached) {
		return cached
	}

	const task: Promise<ITask> = new TaskService().get(new TaskModel({id}))
	task.catch(e => {
		if (!isPermanentError(e)) {
			deleteCachedTaskLink(id, task)
		}
	})
	setCachedTaskLink(id, task)
	return task
}
