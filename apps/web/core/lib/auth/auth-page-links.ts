import { BRANDING_LINKS_SET_BY_OPERATOR, PRIVACY_POLICY_LINK, TERMS_LINK } from '@/core/constants/config/constants';

/** A link of the auth pages, or '' when the deployment turned it off or the page may only link to the operator's. */
export function linkAllowed(link: string, setByOperator: boolean, operatorLinksOnly: boolean) {
	if (!operatorLinksOnly) {
		return link;
	}
	if (setByOperator) {
		return link;
	}
	return '';
}

/** The Terms and Privacy links an auth page may show, the same in its footer and in its form. */
export function legalLinksOf(operatorLinksOnly = false) {
	const termsLink = linkAllowed(TERMS_LINK, BRANDING_LINKS_SET_BY_OPERATOR.terms, operatorLinksOnly);
	const privacyPolicyLink = linkAllowed(
		PRIVACY_POLICY_LINK,
		BRANDING_LINKS_SET_BY_OPERATOR.privacy,
		operatorLinksOnly
	);
	return { termsLink, privacyPolicyLink };
}
