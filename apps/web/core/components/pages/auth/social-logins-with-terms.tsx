'use client';

import SocialLogins from '@/core/components/auth/social-logins-buttons';
import { useShownAuthProviders } from '@/core/components/auth/use-shown-auth-providers';
import { legalLinksOf } from '@/core/lib/auth/auth-page-links';
import { SignupTermsNotice, TERMS_NOTICE_ID, termsNoticeIdOf } from './signup/signup-terms-notice';

/** Where the sentence about the Terms stands: a page keeps more room for it under several rows of buttons. */
export type TTermsUnderProviders = 'none' | 'under-one-row' | 'under-several-rows';

const SOCIAL_PROVIDERS_PER_ROW = 2;

/**
 * A social provider creates the account of a person who has none: the Terms are named under its button. Not for Ever
 * ID alone, which asks in its own confirmation, nor for a deployment without Terms.
 */
export function useTermsUnderProviders(): TTermsUnderProviders {
	const { everId, socialProviders } = useShownAuthProviders();
	const hasTerms = Boolean(legalLinksOf().termsLink);
	const hasSocialProvider = socialProviders.length > 0;
	const namesTerms = hasTerms && hasSocialProvider;

	if (!namesTerms) {
		return 'none';
	}
	const fillsSeveralRows = socialProviders.length > SOCIAL_PROVIDERS_PER_ROW;
	const hasSeveralRows = fillsSeveralRows || Boolean(everId);
	if (hasSeveralRows) {
		return 'under-several-rows';
	}
	return 'under-one-row';
}

interface ISocialLoginsWithTerms {
	/** False on a page that asks about the documents in another way. */
	namesTerms?: boolean;
}

/** The provider buttons of an auth page, with the sentence about the Terms when one of them can create an account. */
export function SocialLoginsWithTerms({ namesTerms = true }: Readonly<ISocialLoginsWithTerms>) {
	const termsUnderProviders = useTermsUnderProviders();
	const showsNotice = namesTerms && termsUnderProviders !== 'none';

	return (
		<>
			<SocialLogins providersNoticeId={termsNoticeIdOf(showsNotice)} />
			{showsNotice && <SignupTermsNotice id={TERMS_NOTICE_ID} className="mt-4" />}
		</>
	);
}
