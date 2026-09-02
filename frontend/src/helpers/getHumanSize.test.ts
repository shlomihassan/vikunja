import {describe, it, expect} from 'vitest'
import {getHumanSize} from './getHumanSize'

describe('getHumanSize', () => {
	it('shows bytes as-is', () => {
		expect(getHumanSize(500)).toBe('500 B')
	})

	it('converts exactly 1024 bytes to 1 KB, not 1024 B', () => {
		expect(getHumanSize(1024)).toBe('1 KB')
	})

	it('converts exactly 1 MB (1024*1024 bytes) to 1 MB, not 1024 KB', () => {
		expect(getHumanSize(1024 * 1024)).toBe('1 MB')
	})

	it('converts a value just under 1 MB correctly', () => {
		expect(getHumanSize(1024 * 1023)).toBe('1023 KB')
	})
})
