import {getFullBaseUrl} from '@/helpers/getFullBaseUrl'

/**
 * Returns the task id if `href` points at this app's task detail route
 * (same origin, respecting the base path), otherwise null.
 */
export function parseTaskIdFromUrl(href: string): number | null {
	if (!href) {
		return null
	}

	let url: URL
	try {
		url = new URL(href, window.location.origin)
	} catch {
		return null
	}

	if (url.origin !== window.location.origin) {
		return null
	}

	const prefix = getFullBaseUrl() + 'tasks/'
	if (!url.pathname.startsWith(prefix)) {
		return null
	}

	const rest = url.pathname.slice(prefix.length)
	if (!/^\d+$/.test(rest)) {
		return null
	}

	const id = Number(rest)
	return id > 0 ? id : null
}
