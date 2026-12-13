/** @jest-environment jsdom */
/**
 * On the sign-in page too, a Google, GitHub, Facebook or Twitter button creates the account of a person who has none:
 * the sentence about the Terms stands under these buttons, on the code form, the password form and the step of the
 * e-mailed code. The page, its hooks, its forms and its buttons are the real ones; only the API's answers are set here.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import english from '@/locales/en.json';
import { RuntimeEnvProvider } from '@/core/components/providers/runtime-env-provider';
import type { AuthMethod } from '@/core/components/auth/kit/auth-method-switch';
import { ApiErrorService } from '@/core/services/client/api-error.service';
import { SignInPage } from './sign-in-page';

const ALL_PROVIDERS = 'ever-id,facebook,google,github,twitter';
const PROVIDER_BUTTONS = ['Facebook', 'Google', 'GitHub', 'Twitter'];
const SENTENCE = 'By creating an account you agree to the Terms of service and acknowledge the Privacy policy.';

const mockDeployment = { terms: '', isDemo: false };
const mockSignInWithPassword = jest.fn();

jest.mock('@/core/constants/config/constants', () => {
	const constants = Object.create(jest.requireActual('@/core/constants/config/constants'));
	Object.defineProperty(constants, 'TERMS_LINK', { get: () => mockDeployment.terms });
	Object.defineProperty(constants, 'PRIVACY_POLICY_LINK', { value: 'https://example.com/privacy' });
	Object.defineProperty(constants, 'IS_DEMO_MODE', { get: () => mockDeployment.isDemo });
	return constants;
});
jest.mock('next/navigation', () => ({
	useSearchParams: () => new URLSearchParams(),
	usePathname: () => '/auth/passcode',
	useRouter: () => ({ replace: jest.fn() })
}));
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null, update: jest.fn() }) }));
// A server action: the real module imports next-auth, which only runs on the server.
jest.mock('@/core/lib/helpers/social-logins', () => ({ signInFunction: jest.fn() }));
jest.mock('@/core/lib/auth/navigate-after-sign-in', () => ({ navigateAfterSignIn: jest.fn() }));
jest.mock('@/core/services/client/api/auth/auth.service', () => ({
	authService: {
		signInEmail: () => Promise.resolve({ data: { status: 200 } }),
		signInEmailPassword: () => mockSignInWithPassword()
	}
}));
jest.mock('@/core/services/client/api/auth/ever-id.service', () => ({ everIdService: {} }));
jest.mock('@/core/components/layouts/default-layout/auth-layout', () => ({
	AuthLayout: ({ children, stage }: { children: ReactNode; stage?: string }) => (
		<main data-stage={stage}>{children}</main>
	)
}));
jest.mock('@/core/components/auth/scenes/auth-scenes', () => ({
	AccountScene: () => null,
	InboxScene: () => null,
	PickedWorkspaceScene: () => null
}));
jest.mock('@/core/components/auth/demo-accounts-section', () => ({ DemoAccountsSection: () => null }));
jest.mock('@/core/components/auth/demo-credentials-dropdown', () => ({ DemoCredentialsDropdown: () => null }));
jest.mock('./workspace-steps', () => ({ CodeWorkspaceStep: () => null, PasswordWorkspaceStep: () => null }));

function renderSignIn(providers: string, method: AuthMethod = 'code') {
	return render(
		<RuntimeEnvProvider env={{ EVER_TEAMS_AUTH_PROVIDERS: providers }}>
			<NextIntlClientProvider locale="en" messages={english} timeZone="UTC">
				<SignInPage defaultMethod={method} />
			</NextIntlClientProvider>
		</RuntimeEnvProvider>
	);
}

async function press(buttonName: string) {
	await act(async () => {
		fireEvent.click(screen.getByRole('button', { name: buttonName }));
	});
}

function type(label: string, name: string, value: string) {
	fireEvent.change(screen.getByLabelText(label), { target: { name, value } });
}

async function askForCode() {
	type('E-mail', 'email', 'marie@example.com');
	await press('Send me a code');
	expect(screen.getByRole('button', { name: 'Use another e-mail' })).toBeTruthy();
}

async function haveThePasswordRefused() {
	type('E-mail', 'email', 'marie@example.com');
	type('Password', 'password', 'not-the-password');
	await press('Sign in');
	expect(screen.getByRole('alert').textContent).toBe('Incorrect email address or password');
}

function shownNotices() {
	return Array.from(document.querySelectorAll('#signup-terms-notice'), (notice) => notice.textContent);
}

function describedButtons() {
	const buttons = screen.getAllByRole('button');
	const described = buttons.filter((button) => button.getAttribute('aria-describedby') === 'signup-terms-notice');
	return described.map((button) => button.textContent);
}

function stage() {
	return screen.getByRole('main').dataset.stage;
}

function expectTermsUnderProviders() {
	expect(shownNotices()).toEqual([SENTENCE]);
	expect(describedButtons()).toEqual(PROVIDER_BUTTONS);
	const notice = document.getElementById('signup-terms-notice') as HTMLElement;
	const lastButton = screen.getByRole('button', { name: 'Twitter' });
	expect(lastButton.compareDocumentPosition(notice)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
}

function expectNoTerms() {
	expect(shownNotices()).toEqual([]);
	expect(screen.queryByText(/By creating an account/)).toBeNull();
	expect(describedButtons()).toEqual([]);
	expect(stage()).toBe('usual');
}

beforeEach(() => {
	mockDeployment.terms = 'https://example.com/terms';
	mockDeployment.isDemo = false;
	mockSignInWithPassword.mockRejectedValue(new ApiErrorService('Unauthorized', 401));
});

describe('the Terms under the provider buttons of the sign-in', () => {
	it.each<AuthMethod>(['code', 'password'])('are named on the %s form', (method) => {
		renderSignIn(ALL_PROVIDERS, method);

		expectTermsUnderProviders();
	});

	it('are named on the step of the e-mailed code', async () => {
		renderSignIn(ALL_PROVIDERS);

		await askForCode();

		expectTermsUnderProviders();
	});

	describe.each([
		['with Ever ID alone', 'ever-id', {}],
		['on a deployment without Terms', ALL_PROVIDERS, { terms: '' }],
		['in demo mode', ALL_PROVIDERS, { isDemo: true }]
	])('are not named %s', (_case, providers, deployment) => {
		beforeEach(() => {
			Object.assign(mockDeployment, deployment);
		});

		it.each<AuthMethod>(['code', 'password'])('on the %s form', (method) => {
			renderSignIn(providers, method);

			expectNoTerms();
		});

		it('on the step of the e-mailed code', async () => {
			renderSignIn(providers);

			await askForCode();

			expectNoTerms();
		});
	});

	it('leave the buttons as they were on a deployment without Terms', () => {
		mockDeployment.terms = '';

		renderSignIn(ALL_PROVIDERS);

		for (const name of ['Login with Ever ID', ...PROVIDER_BUTTONS]) {
			expect(screen.getByRole('button', { name })).toBeTruthy();
		}
	});
});

describe('the frame of the sign-in page', () => {
	it.each([
		['google', 'taller'],
		['google,github', 'taller'],
		['google,github,twitter', 'tallest'],
		['ever-id,google', 'tallest'],
		[ALL_PROVIDERS, 'tallest'],
		['ever-id', 'usual']
	])('keeps one height with %s, from one form to the next and on an error', async (providers, expected) => {
		renderSignIn(providers);
		expect(stage()).toBe(expected);

		fireEvent.click(screen.getByRole('tab', { name: 'Password' }));
		expect(stage()).toBe(expected);

		await haveThePasswordRefused();
		expect(stage()).toBe(expected);

		fireEvent.click(screen.getByRole('tab', { name: 'E-mail code' }));
		await askForCode();
		expect(stage()).toBe(expected);
	});
});
