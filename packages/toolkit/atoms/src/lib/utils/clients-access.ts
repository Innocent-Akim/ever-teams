import { PermissionsEnum } from '@ever-teams/toolkit-types';
import type { IPermission } from '@ever-teams/toolkit-types';

/**
 * Whether the signed-in person may read the organization's clients: 'unknown' until the permissions of their role have
 * been read, then 'allowed' or 'refused'.
 */
export type ClientsAccess = 'allowed' | 'refused' | 'unknown';

/**
 * The API reads the clients only for a role that holds ORG_CONTACT_VIEW, and refuses (403) the others: the timer's
 * client picker reads them only once the permissions say the role may. The API lists only the switched-on rows of the
 * role; a row switched off does not count either, as in the web app.
 */
export function clientsAccessOf(permissions: IPermission[] | null): ClientsAccess {
	if (!Array.isArray(permissions)) {
		return 'unknown';
	}
	const mayRead = permissions.some(
		({ permission, enabled }) => permission === PermissionsEnum.ORG_CONTACT_VIEW && enabled !== false
	);
	return mayRead ? 'allowed' : 'refused';
}
