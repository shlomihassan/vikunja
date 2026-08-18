<template>
	<form
		class="credentials-form"
		novalidate
		@submit.prevent="submit"
	>
		<p>{{ $t('migrate.credentials.description', {name: migratorName}) }}</p>
		<Message
			v-if="error"
			variant="danger"
			class="mbe-4"
		>
			{{ error }}
		</Message>
		<FormField
			id="migration-url"
			v-model="credentials.url"
			v-focus
			:label="$t('migrate.credentials.url', {name: migratorName})"
			:placeholder="$t('migrate.credentials.urlPlaceholder')"
			:error="credentialsErrors.url"
			type="url"
			autocomplete="url"
		/>
		<fieldset class="field">
			<legend class="label">
				{{ $t('migrate.credentials.authMethod') }}
			</legend>
			<div class="control auth-method">
				<label class="radio">
					<input
						v-model="authMethod"
						type="radio"
						name="auth-method"
						value="token"
					>
					{{ $t('migrate.credentials.authToken') }}
				</label>
				<label class="radio">
					<input
						v-model="authMethod"
						type="radio"
						name="auth-method"
						value="password"
					>
					{{ $t('migrate.credentials.authPassword') }}
				</label>
			</div>
		</fieldset>
		<template v-if="authMethod === 'token'">
			<FormField
				id="migration-token"
				v-model="credentials.token"
				:label="$t('migrate.credentials.token')"
				:placeholder="$t('migrate.credentials.tokenPlaceholder', {name: migratorName})"
				:error="credentialsErrors.token"
				type="password"
				autocomplete="off"
				aria-describedby="migration-token-help"
			/>
			<p
				id="migration-token-help"
				class="help"
			>
				{{ $t('migrate.credentials.tokenHelp', {name: migratorName}) }}
			</p>
		</template>
		<template v-else>
			<FormField
				id="migration-username"
				v-model="credentials.username"
				:label="$t('migrate.credentials.username')"
				:error="credentialsErrors.username"
				type="text"
				autocomplete="off"
			/>
			<FormField
				id="migration-password"
				v-model="credentials.password"
				:label="$t('migrate.credentials.password')"
				:error="credentialsErrors.password"
				type="password"
				autocomplete="off"
				aria-describedby="migration-password-help"
			/>
			<p
				id="migration-password-help"
				class="help"
			>
				{{ $t('migrate.credentials.passwordHelp', {name: migratorName}) }}
			</p>
		</template>
		<XButton
			type="submit"
			:loading="loading"
			:disabled="loading || undefined"
		>
			{{ $t('migrate.credentials.start') }}
		</XButton>
	</form>
</template>

<script setup lang="ts">
import {reactive, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import FormField from '@/components/input/FormField.vue'
import Message from '@/components/misc/Message.vue'

import type {MigrationConfig} from '@/services/migrator/abstractMigration'

const props = defineProps<{
	migratorName: string,
	loading: boolean,
	error: string,
}>()

const emit = defineEmits<{
	submit: [config: MigrationConfig],
	clearError: [],
}>()

const {t} = useI18n({useScope: 'global'})

const authMethod = ref<'token' | 'password'>('token')
const credentials = reactive({url: '', token: '', username: '', password: ''})
const credentialsErrors = reactive<{
	url: string | null,
	token: string | null,
	username: string | null,
	password: string | null,
}>({url: null, token: null, username: null, password: null})

function submit() {
	emit('clearError')

	const url = credentials.url.trim()
	credentialsErrors.url = url === '' ? t('migrate.credentials.urlRequired', {name: props.migratorName}) : null

	if (authMethod.value === 'token') {
		credentialsErrors.token = credentials.token.trim() === '' ? t('migrate.credentials.tokenRequired') : null
		credentialsErrors.username = null
		credentialsErrors.password = null
	} else {
		credentialsErrors.token = null
		credentialsErrors.username = credentials.username.trim() === '' ? t('migrate.credentials.usernameRequired') : null
		credentialsErrors.password = credentials.password === '' ? t('migrate.credentials.passwordRequired') : null
	}

	if (credentialsErrors.url || credentialsErrors.token || credentialsErrors.username || credentialsErrors.password) {
		return
	}

	emit('submit', authMethod.value === 'token'
		? {url, token: credentials.token.trim()}
		: {url, username: credentials.username.trim(), password: credentials.password})
}
</script>

<style lang="scss" scoped>
.credentials-form {
	max-inline-size: 500px;
}

fieldset {
	border: 0;
	margin: 0;
	padding: 0;
}

.auth-method {
	display: flex;
	flex-wrap: wrap;
	gap: 1rem;
}
</style>
