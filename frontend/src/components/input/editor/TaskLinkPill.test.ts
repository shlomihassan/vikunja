import {describe, it, expect, beforeEach, vi} from 'vitest'
import {mount, flushPromises} from '@vue/test-utils'

const fetchTaskForLink = vi.fn()
vi.mock('./taskLinkCache', () => ({
	fetchTaskForLink: (id: number) => fetchTaskForLink(id),
}))

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
	...await importOriginal<typeof import('vue-router')>(),
	useRouter: () => ({push}),
}))

const baseStore = {currentProject: null as {id: number} | null}
vi.mock('@/stores/base', () => ({
	useBaseStore: () => baseStore,
}))

const projectStore = {projects: {} as Record<number, {id: number, title: string}>}
vi.mock('@/stores/projects', () => ({
	useProjectStore: () => projectStore,
}))

import TaskLinkPill from './TaskLinkPill.vue'

const HREF = 'http://localhost:3000/tasks/5'

function makeTask(overrides: Record<string, unknown> = {}) {
	return {
		id: 5,
		title: 'Fix the thing',
		identifier: 'FT-12',
		index: 12,
		done: false,
		projectId: 1,
		...overrides,
	}
}

async function mountPill(props: Partial<{href: string, editable: boolean}> = {}) {
	const wrapper = mount(TaskLinkPill, {
		props: {
			href: HREF,
			editable: false,
			...props,
		},
		global: {
			stubs: {
				TaskGlanceTooltip: {template: '<span><slot /></span>'},
				Icon: {template: '<i />'},
			},
		},
	})
	await flushPromises()
	return wrapper
}

describe('TaskLinkPill', () => {
	beforeEach(() => {
		baseStore.currentProject = null
		projectStore.projects = {}
		fetchTaskForLink.mockReset()
		push.mockReset()
	})

	it('shows the href while loading', () => {
		fetchTaskForLink.mockReturnValue(new Promise(() => {}))
		const wrapper = mount(TaskLinkPill, {props: {href: HREF, editable: false}})

		expect(wrapper.find('.task-link-pill--loading').text()).toBe(HREF)
	})

	it('renders identifier and title once loaded', async () => {
		fetchTaskForLink.mockResolvedValue(makeTask())
		const wrapper = await mountPill()

		expect(wrapper.find('.task-link-pill__identifier').text()).toBe('FT-12')
		expect(wrapper.find('.task-link-pill__title').text()).toBe('Fix the thing')
		expect(wrapper.find('.task-link-pill--done').exists()).toBe(false)
	})

	it('falls back to #index when the task has no identifier', async () => {
		fetchTaskForLink.mockResolvedValue(makeTask({identifier: ''}))
		const wrapper = await mountPill()

		expect(wrapper.find('.task-link-pill__identifier').text()).toBe('#12')
	})

	it('marks done tasks', async () => {
		fetchTaskForLink.mockResolvedValue(makeTask({done: true}))
		const wrapper = await mountPill()

		expect(wrapper.find('.task-link-pill--done').exists()).toBe(true)
	})

	it('shows the project name when the task lives in another project', async () => {
		projectStore.projects = {2: {id: 2, title: 'Other project'}}
		baseStore.currentProject = {id: 1}
		fetchTaskForLink.mockResolvedValue(makeTask({projectId: 2}))

		const wrapper = await mountPill()

		expect(wrapper.find('.task-link-pill__project').text()).toBe('Other project ›')
	})

	it('hides the project name when the task is in the current project', async () => {
		projectStore.projects = {1: {id: 1, title: 'Current'}}
		baseStore.currentProject = {id: 1}
		fetchTaskForLink.mockResolvedValue(makeTask({projectId: 1}))

		const wrapper = await mountPill()

		expect(wrapper.find('.task-link-pill__project').exists()).toBe(false)
	})

	it('renders a plain anchor when the fetch fails', async () => {
		fetchTaskForLink.mockRejectedValue(new Error('nope'))
		const wrapper = await mountPill()

		const link = wrapper.find('a.task-link-pill--fallback')
		expect(link.exists()).toBe(true)
		expect(link.attributes('href')).toBe(HREF)
		expect(link.text()).toBe(HREF)
	})

	it('navigates via the router in preview mode', async () => {
		fetchTaskForLink.mockResolvedValue(makeTask())
		const wrapper = await mountPill({editable: false})

		await wrapper.find('a.task-link-pill--task').trigger('click')

		expect(push).toHaveBeenCalledWith({name: 'task.detail', params: {id: 5}})
	})

	it('does not navigate in edit mode', async () => {
		fetchTaskForLink.mockResolvedValue(makeTask())
		const wrapper = await mountPill({editable: true})

		await wrapper.find('a.task-link-pill--task').trigger('click')

		expect(push).not.toHaveBeenCalled()
	})
})
