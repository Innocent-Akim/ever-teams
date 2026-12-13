import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/core/lib/helpers';
import { legalLinksOf } from '@/core/lib/auth/auth-page-links';
import { AUTH_HINT, AUTH_TEXT_LINK } from '@/core/components/auth/kit/auth-recipes';

export const TERMS_NOTICE_ID = 'signup-terms-notice';

/** What the button that creates the account is described by, when the sentence is shown. */
export function termsNoticeIdOf(isShown: boolean) {
	if (isShown) {
		return TERMS_NOTICE_ID;
	}
	return undefined;
}

/** Opens in a new tab: what the person typed in the form stays. */
function documentLinkTo(href: string) {
	return function DocumentLink(name: ReactNode) {
		return (
			<a href={href} target="_blank" rel="noreferrer" className={AUTH_TEXT_LINK}>
				{name}
			</a>
		);
	};
}

/** For a deployment that has Terms. Without a privacy policy, the sentence speaks of the Terms alone. */
export function SignupTermsNotice({ id, className }: Readonly<{ id: string; className?: string }>) {
	const t = useTranslations();
	const { termsLink, privacyPolicyLink } = legalLinksOf();
	const terms = documentLinkTo(termsLink);

	let sentence = t.rich('auth.signUp.TERMS_ONLY_NOTICE', { terms });
	if (privacyPolicyLink) {
		const privacy = documentLinkTo(privacyPolicyLink);
		sentence = t.rich('auth.signUp.TERMS_NOTICE', { terms, privacy });
	}

	return (
		<p id={id} className={cn(AUTH_HINT, className)}>
			{sentence}
		</p>
	);
}
