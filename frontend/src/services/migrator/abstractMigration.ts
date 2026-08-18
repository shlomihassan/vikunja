import AbstractService from '../abstractService'
import {apiV2Url} from '@/helpers/fetcher'

export type MigrationConfig =
	| { code: string }
	| { url: string, token: string }
	| { url: string, username: string, password: string }

export type MigrationApiVersion = 'v1' | 'v2'

function migrationPath(serviceUrlKey: string, endpoint: string, apiVersion: MigrationApiVersion): string {
	return apiVersion === 'v2'
		? apiV2Url(`migration/${serviceUrlKey}/${endpoint}`)
		: `/migration/${serviceUrlKey}/${endpoint}`
}

// This service builds on top of the abstract service and basically just hides away method names.
// It enables migration services to be created with minimal overhead and even better method names.
export default class AbstractMigrationService extends AbstractService<MigrationConfig> {
	serviceUrlKey = ''
	apiVersion: MigrationApiVersion = 'v1'

	constructor(serviceUrlKey: string, apiVersion: MigrationApiVersion = 'v1') {
		super({
			update: migrationPath(serviceUrlKey, 'migrate', apiVersion),
		})
		this.serviceUrlKey = serviceUrlKey
		this.apiVersion = apiVersion
	}

	// Only v1 has an auth url; credentials migrators don't use it.
	getAuthUrl() {
		return this.getM('/migration/' + this.serviceUrlKey + '/auth')
	}

	getStatus() {
		return this.getM(migrationPath(this.serviceUrlKey, 'status', this.apiVersion))
	}

	migrate(data: MigrationConfig) {
		return this.update(data)
	}
}
