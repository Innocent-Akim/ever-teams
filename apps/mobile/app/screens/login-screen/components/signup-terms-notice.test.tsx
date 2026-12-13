import React from 'react';
import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import FillUserInfoForm from './fill-user-info-form';

const mockBranding = { termsLink: '', privacyPolicyLink: '' };

jest.mock('../../../config', () => ({
	__esModule: true,
	default: {
		get branding() {
			return mockBranding;
		}
	}
}));
jest.mock('../../../i18n', () => jest.requireActual('../../../i18n/translate'));
jest.mock('../../../models', () => {
	const authenticationStore = {
		authEmail: 'marie@example.com',
		authUsername: 'Marie Example',
		setAuthEmail: jest.fn(),
		setAuthUsername: jest.fn()
	};
	return { useStores: () => ({ authenticationStore }) };
});
jest.mock('../../../../src/components/icons', () =>
	jest.requireActual('../../../../test/icons-stand-in').iconsStandIn()
);
jest.mock('./sign-in-field', () => ({ SignInField: () => null }));
jest.mock('../../../theme', () => ({
	...jest.requireActual('../../../theme/typography'),
	useWebTheme: () => jest.requireActual('../../../../src/theme/use-theme').themeFor('light')
}));

async function renderLastStep() {
	const createNewTeam = jest.fn();
	await render(
		<FillUserInfoForm isLoading={false} errors={{}} setScreenStatus={jest.fn()} createNewTeam={createNewTeam} />
	);
	return createNewTeam;
}

describe('the Terms under the button that creates the account', () => {
	let openURL: jest.SpyInstance;

	beforeEach(() => {
		mockBranding.termsLink = 'https://example.com/terms';
		mockBranding.privacyPolicyLink = 'https://example.com/privacy';
		jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
		openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it('says what creating an account accepts, with both documents opening in the browser', async () => {
		await renderLastStep();

		expect(
			screen.getByText(
				'By creating an account you agree to the Terms of service and acknowledge the Privacy policy.'
			)
		).toBeTruthy();

		await fireEvent.press(screen.getByRole('link', { name: 'Terms of service' }));
		expect(openURL).toHaveBeenLastCalledWith('https://example.com/terms');

		await fireEvent.press(screen.getByRole('link', { name: 'Privacy policy' }));
		expect(openURL).toHaveBeenLastCalledWith('https://example.com/privacy');
	});

	it('leaves the button as it was: one press creates the account', async () => {
		const createNewTeam = await renderLastStep();

		await fireEvent.press(screen.getByRole('button', { name: 'Create Team' }));

		expect(createNewTeam).toHaveBeenCalledTimes(1);
	});

	it('speaks of the Terms alone when the deployment has no privacy policy', async () => {
		mockBranding.privacyPolicyLink = '';

		await renderLastStep();

		expect(screen.getByText('By creating an account you agree to the Terms of service.')).toBeTruthy();
		expect(screen.getAllByRole('link')).toHaveLength(1);
	});

	it('says nothing once the deployment turns its Terms off', async () => {
		await renderLastStep();
		expect(screen.getByText(/By creating an account/)).toBeTruthy();
		await screen.unmount();

		mockBranding.termsLink = '';
		await renderLastStep();

		expect(screen.getByRole('button', { name: 'Create Team' })).toBeTruthy();
		expect(screen.queryByText(/By creating an account/)).toBeNull();
		expect(screen.queryByRole('link')).toBeNull();
	});
});
