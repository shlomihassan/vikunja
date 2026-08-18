import {describe, it, expect} from 'vitest'
import {getTopLayerContainer} from './getTopLayerContainer'

describe('getTopLayerContainer', () => {
	it('returns the closest open dialog ancestor', () => {
		document.body.innerHTML = '<dialog open><div id="inner"></div></dialog>'
		const dialog = document.querySelector('dialog')
		const inner = document.querySelector('#inner')

		expect(getTopLayerContainer(inner)).toBe(dialog)
	})

	it('falls back to document.body when no open dialog is an ancestor', () => {
		document.body.innerHTML = '<div id="inner"></div>'
		const inner = document.querySelector('#inner')

		expect(getTopLayerContainer(inner)).toBe(document.body)
	})

	it('falls back to document.body for a null element', () => {
		expect(getTopLayerContainer(null)).toBe(document.body)
	})
})
