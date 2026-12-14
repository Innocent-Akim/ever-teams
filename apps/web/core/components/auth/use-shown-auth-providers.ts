'use client';

import { useRuntimeEnvValue } from '@/core/components/providers/runtime-env-provider';
import { IS_DEMO_MODE } from '@/core/constants/config/constants';

/** The next-auth provider id of Ever ID (the server-only config module is not imported here, see below). */
const EVER_ID = { id: 'ever-id', name: 'Ever ID' };

/** The providers with a button, in its order. The others (apple, slack, ...) have none. */
const SOCIAL_PROVIDERS = [
	{ id: 'facebook', name: 'Facebook' },
	{ id: 'google', name: 'Google' },
	{ id: 'github', name: 'GitHub' },
	{ id: 'twitter', name: 'Twitter' }
] as const;

/**
 * Which providers are usable is decided on the server (their client ids are server-only config) and
 * published as EVER_TEAMS_AUTH_PROVIDERS, a comma list of next-auth provider ids (see
 * core/services/server/runtime-env.ts). Importing the provider module here instead would ship
 * next-auth's providers to the browser and still find no client id there, so no button ever showed.
 */
function parseProviderIds(value: string | undefined): Set<string> {
	return new Set((value ?? '').split(',').map((id) => id.trim()));
}

/** The provider buttons an auth page shows: Ever ID, which has a button of its own, and the others. None in demo mode. */
export function useShownAuthProviders() {
	const configuredIds = parseProviderIds(useRuntimeEnvValue('EVER_TEAMS_AUTH_PROVIDERS'));

	if (IS_DEMO_MODE) {
		return { everId: null, socialProviders: [] };
	}

	const socialProviders = SOCIAL_PROVIDERS.filter((provider) => configuredIds.has(provider.id));
	if (configuredIds.has(EVER_ID.id)) {
		return { everId: EVER_ID, socialProviders };
	}
	return { everId: null, socialProviders };
}
