'use client';

import { IconsBrandGoogleSolid, IconsFacebook, IconsGithubFilled, IconsTwitterFilled } from '@/core/components/icons';
import { signInFunction } from '../../lib/helpers/social-logins';
import { Button } from '../common/button';
import { EverIdLoginButton } from './ever-id-login-button';
import { useShownAuthProviders } from './use-shown-auth-providers';
import { useTranslations } from 'next-intl';

const PROVIDER_ICONS = {
	facebook: <IconsFacebook aria-hidden="true" className="size-4" />,
	google: <IconsBrandGoogleSolid aria-hidden="true" className="size-4" />,
	github: <IconsGithubFilled aria-hidden="true" className="size-4" />,
	twitter: <IconsTwitterFilled aria-hidden="true" className="size-4" />
};

function providerCellClassOf(spansRow: boolean) {
	if (spansRow) {
		return 'col-span-2';
	}
	return undefined;
}

interface ISocialLogins {
	/** The id of a sentence about what these providers' buttons do. Ever ID has its own confirmation. */
	providersNoticeId?: string;
}

export default function SocialLogins({ providersNoticeId }: Readonly<ISocialLogins>) {
	const t = useTranslations();
	const { everId, socialProviders } = useShownAuthProviders();
	const hasProviders = socialProviders.length > 0;

	if (!hasProviders && !everId) {
		return null;
	}

	const lastIndex = socialProviders.length - 1;
	const hasOddCount = socialProviders.length % 2 === 1;

	return (
		<div className="flex flex-col gap-5">
			<div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
				<span aria-hidden="true" className="h-px bg-border" />
				<span className="text-xs text-muted-foreground">{t('pages.auth.OR_CONTINUE_WITH')}</span>
				<span aria-hidden="true" className="h-px bg-border" />
			</div>

			<div className="flex flex-col gap-2.5">
				{everId && (
					<form
						onSubmit={(e) => {
							e.preventDefault();
							void signInFunction(everId);
						}}
					>
						<EverIdLoginButton />
					</form>
				)}

				{hasProviders && (
					<div className="grid grid-cols-2 gap-2.5">
						{socialProviders.map((provider, index) => {
							const isLast = index === lastIndex;
							const spansRow = isLast && hasOddCount;

							return (
								<form
									key={provider.id}
									className={providerCellClassOf(spansRow)}
									onSubmit={(e) => {
										e.preventDefault();
										void signInFunction(provider);
									}}
								>
									<Button
										type="submit"
										variant="outline"
										aria-describedby={providersNoticeId}
										className="w-full max-sm:h-11"
									>
										{PROVIDER_ICONS[provider.id]}
										{provider.name}
									</Button>
								</form>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
}
