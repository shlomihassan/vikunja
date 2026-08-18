import {getActivePinia} from 'pinia'

import {getFullBaseUrl} from '@/helpers/getFullBaseUrl'
import {useConfigStore} from '@/stores/config'

interface AppBase {
	origin: string
	/** always ends with a trailing slash */
	pathname: string
}

function getAcceptedBases(): AppBase[] {
	const bases: AppBase[] = [{
		origin: window.location.origin,
		pathname: getFullBaseUrl(),
	}]

	// Permalinks the app itself generates (comment links, notification mails) use the configured
	// frontend url, which can differ from the origin the user currently has open.
	if (getActivePinia() === undefined) {
		return bases
	}

	const {frontendUrl} = useConfigStore()
	if (!frontendUrl) {
		return bases
	}

	let base: URL
	try {
		base = new URL(frontendUrl)
	} catch {
		return bases
	}

	if (base.protocol !== 'http:' && base.protocol !== 'https:') {
		return bases
	}

	bases.push({
		origin: base.origin,
		pathname: base.pathname.endsWith('/') ? base.pathname : base.pathname + '/',
	})

	return bases
}

/**
 * Returns the task id if `href` points at this app's task detail route
 * (matching either the current origin or the configured frontend url,
 * respecting the base path), otherwise null.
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

	for (const base of getAcceptedBases()) {
		if (url.origin !== base.origin) {
			continue
		}

		const prefix = base.pathname + 'tasks/'
		if (!url.pathname.startsWith(prefix)) {
			continue
		}

		const rest = url.pathname.slice(prefix.length)
		if (!/^\d+$/.test(rest)) {
			continue
		}

		const id = Number(rest)
		if (id > 0) {
			return id
		}
	}

	return null
}
