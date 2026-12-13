/** @jest-environment jsdom */
/**
 * A Google, GitHub, Facebook or Twitter button creates the account from the first step of the sign-up: the sentence
 * about the Terms stands under these buttons. The page, its buttons and the sign-in steps are the real ones, with the
 * providers the server publishes.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import english from '@/locales/en.json';
import { RuntimeEnvProvider } from '@/core/components/providers/runtime-env-provider';
import type { AuthMethod } from '@/core/components/auth/kit/auth-method-switch';
import type { TAuthenticationPasscode } from '@/core/hooks/auth/use-authentication-passcode';
import type { TAuthenticationPassword } from '@/core/hooks/auth/use-authentication-password';
import { CodeStep } from '../sign-in/code-step';
import { CredentialsStep } from '../sign-in/credentials-step';
import AuthSignup from './page-component';

const ALL_PROVIDERS = 'ever-id,facebook,google,github,twitter';
const SENTENCE = 'By creating an account you agree to the Terms of service and acknowledge the Privacy policy.';

const mockDeployment = { terms: '', isDemo: false };

jest.mock('@/core/constants/config/constants', () => {
	const constants = Object.create(jest.requireActual('@/core/constants/config/constants'));
	Object.defineProperty(constants, 'TERMS_LINK', { get: () => mockDeployment.terms });
	Object.defineProperty(constants, 'PRIVACY_POLICY_LINK', { value: 'https://example.com/privacy' });
	Object.defineProperty(constants, 'IS_DEMO_MODE', { get: () => mockDeployment.isDemo });
	Object.defineProperty(constants, 'RECAPTCHA_SITE_KEY', { value: { value: '' } });
	return constants;
});
jest.mock('next/navigation', () => ({
	useSearchParams: () => new URLSearchParams()
}));
// A server action: the real module imports next-auth, which only runs on the server.
jest.mock('@/core/lib/helpers/social-logins', () => ({ signInFunction: jest.fn() }));
jest.mock('@/core/lib/auth/navigate-after-sign-in', () => ({ navigateAfterSignIn: jest.fn() }));
jest.mock('@/core/services/client/api/auth/auth.service', () => ({ authService: {} }));
jest.mock('@/core/services/client/api/auth/ever-id.service', () => ({ everIdService: {} }));
jest.mock('@/core/components/layouts/default-layout/auth-layout', () => ({
	AuthLayout: ({ children, stage }: { children: ReactNode; stage?: string }) => (
		<main data-stage={stage}>{children}</main>
	)
}));
jest.mock('@/core/components/auth/scenes/auth-scenes', () => ({
	AccountScene: () => null,
	InboxScene: () => null,
	TeamScene: () => null
}));
jest.mock('@/core/components/common/toast-orb', () => ({
	ToastOrb: () => null,
	orbToneColor: () => 'currentColor'
}));
jest.mock('@/core/components/duplicated-components/recaptcha', () => ({ SiteReCAPTCHA: () => null }));
jest.mock('@hcaptcha/react-hcaptcha', () => () => null);
jest.mock('react-turnstile', () => () => null);
jest.mock('@/core/components/auth/demo-accounts-section', () => ({ DemoAccountsSection: () => null }));
jest.mock('@/core/components/auth/kit/auth-code-field', () => ({ AuthCodeField: () => null }));
jest.mock('../sign-in/session-ended-notice', () => ({ SessionEndedNotice: () => null }));

function renderWith(providers: string, page: ReactNode) {
	return render(
		<RuntimeEnvProvider env={{ EVER_TEAMS_AUTH_PROVIDERS: providers }}>
			<NextIntlClientProvider locale="en" messages={english} timeZone="UTC">
				{page}
			</NextIntlClientProvider>
		</RuntimeEnvProvider>
	);
}

function renderSignup(providers: string) {
	return renderWith(providers, <AuthSignup />);
}

async function continueToLastStep() {
	fireEvent.change(screen.getByLabelText('Full name'), { target: { name: 'name', value: 'Marie Example' } });
	fireEvent.change(screen.getByLabelText('E-mail'), { target: { name: 'email', value: 'marie@example.com' } });
	await act(async () => {
		fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
	});
}

function shownNotices() {
	return Array.from(document.querySelectorAll('#signup-terms-notice'), (notice) => notice.textContent);
}

function stage() {
	return screen.getByRole('main').dataset.stage;
}

function describedButtons() {
	const buttons = screen.getAllByRole('button').filter((button) => button.hasAttribute('aria-describedby'));
	return buttons.map((button) => button.textContent);
}

beforeEach(() => {
	mockDeployment.terms = 'https://example.com/terms';
	mockDeployment.isDemo = false;
});

describe('the Terms under the provider buttons of the sign-up', () => {
	it('are named as soon as one provider can create the account', () => {
		renderSignup('google');

		expect(shownNotices()).toEqual([SENTENCE]);
		expect(describedButtons()).toEqual(['Google']);
		const notice = document.getElementById('signup-terms-notice') as HTMLElement;
		const google = screen.getByRole('button', { name: 'Google' });
		expect(google.compareDocumentPosition(notice)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('are never named twice: the sentence goes to the last step with the person', async () => {
		renderSignup(ALL_PROVIDERS);
		expect(shownNotices()).toEqual([SENTENCE]);
		expect(describedButtons()).toEqual(['Facebook', 'Google', 'GitHub', 'Twitter']);

		await continueToLastStep();

		expect(shownNotices()).toEqual([SENTENCE]);
		expect(screen.queryByRole('button', { name: 'Google' })).toBeNull();
		expect(describedButtons()).toEqual(['Create my workspace']);
	});

	it('wait for the last step when Ever ID is the only button: it asks in its own confirmation', async () => {
		renderSignup('ever-id');

		expect(screen.getByRole('button', { name: 'Login with Ever ID' })).toBeTruthy();
		expect(shownNotices()).toEqual([]);
		expect(describedButtons()).toEqual([]);

		await continueToLastStep();
		expect(shownNotices()).toEqual([SENTENCE]);
	});

	it('are not named when the deployment turned them off', () => {
		mockDeployment.terms = '';

		renderSignup(ALL_PROVIDERS);

		expect(screen.getByRole('button', { name: 'Google' })).toBeTruthy();
		expect(shownNotices()).toEqual([]);
		expect(describedButtons()).toEqual([]);
		expect(stage()).toBe('usual');
	});

	it('are not named for a provider without a button, nor in demo mode', () => {
		const page = renderSignup('apple,slack');
		expect(shownNotices()).toEqual([]);
		page.unmount();

		mockDeployment.isDemo = true;
		renderSignup('google');

		expect(screen.queryByRole('button', { name: 'Google' })).toBeNull();
		expect(shownNotices()).toEqual([]);
	});

	it.each([
		['google', 'tall'],
		['google,github', 'tall'],
		['ever-id', 'tall'],
		['google,github,twitter', 'tallest'],
		['ever-id,google', 'tallest'],
		[ALL_PROVIDERS, 'tallest']
	])('have room on both steps with %s, so the frame does not move between them', async (providers, expected) => {
		renderSignup(providers);
		expect(stage()).toBe(expected);

		await continueToLastStep();

		expect(stage()).toBe(expected);
	});
});

describe('the provider buttons of the sign-in', () => {
	const noAction = jest.fn();
	const code = {
		authScreen: { screen: 'email', setScreen: noAction },
		errors: {},
		handleChange: noAction,
		formValues: { email: 'marie@example.com', code: '' },
		inputCodeRef: { current: null },
		leaveEverIdStep: noAction
	} as unknown as TAuthenticationPasscode;
	const password = {
		errors: {},
		handleChange: noAction,
		formValues: { email: 'marie@example.com', password: '' }
	} as unknown as TAuthenticationPassword;

	it.each<AuthMethod>(['code', 'password'])('stay without the sentence on the %s form', (method) => {
		renderWith(
			ALL_PROVIDERS,
			<CredentialsStep method={method} onMethodChange={noAction} code={code} password={password} />
		);

		expect(screen.getByRole('button', { name: 'Google' }).hasAttribute('aria-describedby')).toBe(false);
		expect(screen.queryByText(/By creating an account/)).toBeNull();
	});

	it('stay without the sentence on the step of the e-mailed code', () => {
		renderWith(ALL_PROVIDERS, <CodeStep form={code} />);

		expect(screen.getByRole('button', { name: 'Google' }).hasAttribute('aria-describedby')).toBe(false);
		expect(screen.queryByText(/By creating an account/)).toBeNull();
	});
});
