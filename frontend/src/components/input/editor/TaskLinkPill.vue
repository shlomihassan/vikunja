<template>
	<a
		v-if="state === 'error'"
		:href="href"
		class="task-link-pill task-link-pill--fallback"
		target="_blank"
		rel="noopener noreferrer nofollow"
	>{{ href }}</a>
	<span
		v-else-if="state === 'loading' || task === null"
		class="task-link-pill task-link-pill--loading"
	>{{ href }}</span>
	<TaskGlanceTooltip
		v-else
		:task="task"
	>
		<a
			:href="href"
			class="task-link-pill task-link-pill--task"
			:class="{'task-link-pill--done': task.done}"
			@click="onClick"
		>
			<span
				v-if="projectPrefix"
				class="task-link-pill__project"
			>{{ projectPrefix }} ›</span>
			<span class="task-link-pill__identifier">{{ identifier }}</span>
			<span class="task-link-pill__title">{{ task.title }}</span>
			<Icon
				v-if="task.done"
				icon="check-double"
				class="task-link-pill__done"
			/>
		</a>
	</TaskGlanceTooltip>
</template>

<script lang="ts" setup>
import {computed, ref, watch} from 'vue'
import {useRouter} from 'vue-router'

import type {ITask} from '@/modelTypes/ITask'
import {getTaskIdentifier} from '@/models/task'
import {parseTaskIdFromUrl} from '@/helpers/parseTaskIdFromUrl'
import {useBaseStore} from '@/stores/base'
import {useProjectStore} from '@/stores/projects'
import TaskGlanceTooltip from '@/components/tasks/partials/TaskGlanceTooltip.vue'

import {fetchTaskForLink} from './taskLinkCache'

const props = defineProps<{
	href: string
	// In edit mode the pill behaves like a mention: selectable, no navigation.
	editable: boolean
}>()

const router = useRouter()
const baseStore = useBaseStore()
const projectStore = useProjectStore()

const state = ref<'loading' | 'loaded' | 'error'>('loading')
const task = ref<ITask | null>(null)

const taskId = computed(() => parseTaskIdFromUrl(props.href))

watch(taskId, async (id) => {
	task.value = null
	if (id === null) {
		state.value = 'error'
		return
	}
	state.value = 'loading'
	try {
		const loaded = await fetchTaskForLink(id)
		if (taskId.value !== id) {
			return
		}
		task.value = loaded
		state.value = 'loaded'
	} catch {
		if (taskId.value === id) {
			state.value = 'error'
		}
	}
}, {immediate: true})

const identifier = computed(() => getTaskIdentifier(task.value))

const projectPrefix = computed(() => {
	if (task.value === null) {
		return ''
	}
	const currentProjectId = baseStore.currentProject?.id
	if (currentProjectId !== undefined && currentProjectId === task.value.projectId) {
		return ''
	}
	return projectStore.projects[task.value.projectId]?.title ?? ''
})

function onClick(e: MouseEvent) {
	e.preventDefault()
	if (props.editable || task.value === null) {
		return
	}
	router.push({name: 'task.detail', params: {id: task.value.id}})
}
</script>

<style lang="scss">
.task-link-pill--task {
	display: inline-flex;
	align-items: center;
	gap: .35em;
	max-inline-size: 100%;
	padding: .05em .5em;
	border: 1px solid var(--grey-200);
	border-radius: 9999px;
	background: var(--grey-100);
	color: var(--text);
	text-decoration: none;
	line-height: 1.5;
	vertical-align: baseline;
	transition: background-color $transition, border-color $transition;

	&:hover {
		background: var(--grey-200);
		border-color: var(--grey-300);
		color: var(--text);
	}

	.task-link-pill__project,
	.task-link-pill__identifier {
		color: var(--grey-500);
		font-size: .85em;
		white-space: nowrap;
	}

	.task-link-pill__title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.task-link-pill__done {
		color: var(--success);
		font-size: .85em;
	}

	&.task-link-pill--done .task-link-pill__title {
		text-decoration: line-through;
		color: var(--grey-500);
	}
}

.task-link-pill--loading {
	color: var(--link);
}
</style>
