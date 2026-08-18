<template>
	<NodeViewWrapper
		as="span"
		class="task-link"
		:class="{'task-link--selected': selected}"
	>
		<TaskLinkPill
			:href="node.attrs.href"
			:editable="editor.isEditable"
		/>
	</NodeViewWrapper>
</template>

<script lang="ts" setup>
import {nodeViewProps, NodeViewWrapper} from '@tiptap/vue-3'

import TaskLinkPill from './TaskLinkPill.vue'

defineProps(nodeViewProps)
</script>

<style lang="scss">
.tiptap .task-link {
	display: inline;

	&--selected .task-link-pill--task {
		outline: 2px solid var(--primary);
		outline-offset: 1px;
	}
}
</style>
