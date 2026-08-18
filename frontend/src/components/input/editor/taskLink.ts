import {Node, mergeAttributes} from '@tiptap/core'
import {VueNodeViewRenderer} from '@tiptap/vue-3'

import {parseTaskIdFromUrl} from '@/helpers/parseTaskIdFromUrl'

import TaskLinkView from './TaskLinkView.vue'

/**
 * Inline node for links to tasks on this Vikunja instance.
 *
 * Only exists in memory: a plain `<a href>` whose text equals its href and
 * whose href points at `/tasks/:id` is upgraded on parse and serialized back
 * to the same plain anchor, so stored content never carries special markup.
 * Anchors with custom text fall through to the regular Link mark.
 */
export const TaskLink = Node.create({
	name: 'taskLink',

	group: 'inline',
	inline: true,
	atom: true,
	selectable: true,
	draggable: false,

	addAttributes() {
		// Same order as the Link mark renders them, so re-saving is byte-stable.
		return {
			target: {
				default: null,
			},
			rel: {
				default: null,
			},
			href: {
				default: null,
			},
		}
	},

	parseHTML() {
		return [
			{
				tag: 'a[href]',
				// Must beat the Link mark rule (equal priority = marks first).
				priority: 100,
				getAttrs: (element) => {
					const href = element.getAttribute('href') ?? ''
					if (parseTaskIdFromUrl(href) === null) {
						return false
					}
					if (element.textContent?.trim() !== href) {
						return false
					}
					return {
						target: element.getAttribute('target'),
						rel: element.getAttribute('rel'),
						href,
					}
				},
			},
		]
	},

	renderHTML({node, HTMLAttributes}) {
		return ['a', mergeAttributes(HTMLAttributes), node.attrs.href]
	},

	renderText({node}) {
		return node.attrs.href
	},

	addNodeView() {
		return VueNodeViewRenderer(TaskLinkView)
	},
})
