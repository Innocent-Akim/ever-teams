import React, { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import Config from '../../../config';
import { translateRich } from '../../../i18n';
import { typography, useWebTheme } from '../../../theme';
import { openLinkInBrowser } from '../../../utils/open-link-in-browser';
import { authQuietLinkLookOf } from '../../../../src/theme/auth-look';

interface IDocumentLink {
	url: string;
	children: ReactNode;
}

function DocumentLink({ url, children }: Readonly<IDocumentLink>) {
	const theme = useWebTheme();

	return (
		<Text
			accessibilityRole="link"
			onPress={() => openLinkInBrowser(url)}
			style={[styles.link, { color: theme.colors['primary-ink'] }]}
		>
			{children}
		</Text>
	);
}

/** For a deployment that has Terms. Without a privacy policy, the sentence speaks of the Terms alone. */
export function SignupTermsNotice() {
	const theme = useWebTheme();
	const { termsLink, privacyPolicyLink } = Config.branding;

	if (!termsLink) {
		return null;
	}

	const terms = (name: ReactNode) => <DocumentLink url={termsLink}>{name}</DocumentLink>;
	const privacy = (name: ReactNode) => <DocumentLink url={privacyPolicyLink}>{name}</DocumentLink>;

	let sentence = translateRich('loginScreen.termsOnlyNotice', { terms });
	if (privacyPolicyLink) {
		sentence = translateRich('loginScreen.termsNotice', { terms, privacy });
	}

	return <Text style={[styles.notice, authQuietLinkLookOf(theme)]}>{sentence}</Text>;
}

const styles = StyleSheet.create({
	link: {
		fontFamily: typography.primary.medium
	},
	notice: {
		fontFamily: typography.primary.normal,
		lineHeight: 18,
		marginTop: 16
	}
});
