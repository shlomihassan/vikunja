import {MILLISECONDS_A_DAY} from '@/constants/date'

export function getNextWeekDate(): Date {
	return new Date((new Date()).getTime() + MILLISECONDS_A_DAY)
}
