/** @jest-environment jsdom */
/**
 * The last step of the sign-up as a person reads it, with the real English strings and the real two-step form: the
 * sentence that names the Terms and the privacy policy, and what is left of it when the deployment turned one off.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import english from '@/locales/en.json';
import AuthSignup from './page-component';

const TERMS_LINK = 'https://example.com/terms';
const PRIVACY_POLICY_LINK = 'https://example.com/privacy';
const EVER_ID_DOCUMENT = {
	documentId: 'terms-of-service',
	version: '1',
	title: 'Terms of service',
	url: TERMS_LINK
};

const mockLinks = { terms: '', privacy: '' };
const mockRegisterUserTeam = jest.fn();
const mockSignupPrefill = jest.fn();
let mockQuery = '';

type MockCheckboxProps = { id: string; checked: boolean; onCheckedChange: (checked: boolean) => void };

jest.mock('@/core/constants/config/constants', () => {
	const constants = Object.create(jest.requireActual('@/core/constants/config/constants'));
	Object.defineProperty(constants, 'TERMS_LINK', { get: () => mockLinks.terms });
	Object.defineProperty(constants, 'PRIVACY_POLICY_LINK', { get: () => mockLinks.privacy });
	Object.defineProperty(constants, 'RECAPTCHA_SITE_KEY', { value: { value: '' } });
	return constants;
});
jest.mock('next/navigation', () => ({
	useSearchParams: () => new URLSearchParams(mockQuery)
}));
jest.mock('@/core/lib/auth/navigate-after-sign-in', () => ({ navigateAfterSignIn: jest.fn() }));
jest.mock('@/core/services/client/api/auth/auth.service', () => ({
	authService: { registerUserTeam: (...args: unknown[]) => mockRegisterUserTeam(...args) }
}));
jest.mock('@/core/services/client/api/auth/ever-id.service', () => ({
	everIdService: { signupPrefill: () => mockSignupPrefill() }
}));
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
// jsdom has no PointerEvent, which the checkbox of the app dispatches on a click: a native one stands in.
jest.mock('@/core/components/common/checkbox', () => ({
	Checkbox: ({ id, checked, onCheckedChange }: MockCheckboxProps) => (
		<input id={id} type="checkbox" checked={checked} onChange={(event) => onCheckedChange(event.target.checked)} />
	)
}));
jest.mock('@/core/components/common/toast-orb', () => ({
	ToastOrb: () => null,
	orbToneColor: () => 'currentColor'
}));
jest.mock('@/core/components/auth/social-logins-buttons', () => () => null);
jest.mock('@/core/components/duplicated-components/recaptcha', () => ({ SiteReCAPTCHA: () => null }));
jest.mock('@hcaptcha/react-hcaptcha', () => () => null);
jest.mock('react-turnstile', () => () => null);

function renderSignup() {
	return render(
		<NextIntlClientProvider locale="en" messages={english} timeZone="UTC">
			<AuthSignup />
		</NextIntlClientProvider>
	);
}

async function submitForm(buttonName: string) {
	await act(async () => {
		fireEvent.click(screen.getByRole('button', { name: buttonName }));
	});
}

async function reachLastStepWithEverId(terms: (typeof EVER_ID_DOCUMENT)[]) {
	mockQuery = 'ever_id=signup';
	mockSignupPrefill.mockResolvedValue({
		status: 200,
		data: { name: 'Marie Example', email: 'marie@example.com', terms, flow: 'flow-1' }
	});
	renderSignup();
	await waitFor(() => expect(screen.getByDisplayValue('marie@example.com')).toBeTruthy());

	for (const box of screen.getAllByRole('checkbox')) {
		fireEvent.click(box);
	}
	await submitForm('Continue');
}

async function reachLastStep() {
	const page = renderSignup();
	fireEvent.change(screen.getByLabelText('Full name'), { target: { name: 'name', value: 'Marie Example' } });
	fireEvent.change(screen.getByLabelText('E-mail'), { target: { name: 'email', value: 'marie@example.com' } });
	await submitForm('Continue');
	return page;
}

function hasTallStage() {
	return screen.getByRole('main').dataset.stage === 'tall';
}

function createButton() {
	return screen.getByRole<HTMLButtonElement>('button', { name: 'Create my workspace' });
}

beforeEach(() => {
	mockQuery = '';
	mockLinks.terms = TERMS_LINK;
	mockLinks.privacy = PRIVACY_POLICY_LINK;
	mockRegisterUserTeam.mockReturnValue(new Promise(() => undefined));
});

describe('the Terms at the last step of the sign-up', () => {
	it('says what creating an account accepts, with both documents opening in a new tab', async () => {
		await reachLastStep();

		const notice = document.getElementById('signup-terms-notice');
		expect(notice?.textContent).toBe(
			'By creating an account you agree to the Terms of service and acknowledge the Privacy policy.'
		);
		expect(createButton().getAttribute('aria-describedby')).toBe('signup-terms-notice');

		const terms = screen.getByRole('link', { name: 'Terms of service' });
		const privacy = screen.getByRole('link', { name: 'Privacy policy' });
		expect(terms.getAttribute('href')).toBe(TERMS_LINK);
		expect(terms.getAttribute('target')).toBe('_blank');
		expect(privacy.getAttribute('href')).toBe(PRIVACY_POLICY_LINK);
		expect(privacy.getAttribute('target')).toBe('_blank');
	});

	it('asks for nothing: the account is created without a box to tick', async () => {
		await reachLastStep();

		expect(screen.queryByRole('checkbox')).toBeNull();
		expect(createButton().disabled).toBe(false);
		await submitForm('Create my workspace');

		expect(mockRegisterUserTeam).toHaveBeenCalledTimes(1);
	});

	it('has room for the sentence from the first step, so the frame does not move at the last one', async () => {
		renderSignup();

		expect(hasTallStage()).toBe(true);
	});

	it('speaks of the Terms alone when the deployment has no privacy policy', async () => {
		mockLinks.privacy = '';

		await reachLastStep();

		const notice = document.getElementById('signup-terms-notice');
		expect(notice?.textContent).toBe('By creating an account you agree to the Terms of service.');
		expect(screen.queryByRole('link', { name: 'Privacy policy' })).toBeNull();
	});

	it('says nothing once the deployment turns its Terms off', async () => {
		const page = await reachLastStep();
		expect(screen.getByText(/By creating an account/)).toBeTruthy();
		page.unmount();

		mockLinks.terms = '';
		await reachLastStep();

		expect(createButton().hasAttribute('aria-describedby')).toBe(false);
		expect(hasTallStage()).toBe(false);
		expect(screen.queryByText(/By creating an account/)).toBeNull();
		expect(screen.queryByRole('link', { name: 'Privacy policy' })).toBeNull();
	});

	it('leaves the documents an Ever ID brings to its own box', async () => {
		await reachLastStepWithEverId([EVER_ID_DOCUMENT]);

		expect(createButton()).toBeTruthy();
		expect(screen.queryByText(/By creating an account/)).toBeNull();
	});

	it('is said to a person whose Ever ID brings no document to accept', async () => {
		await reachLastStepWithEverId([]);

		expect(screen.getByText(/By creating an account/)).toBeTruthy();
		expect(createButton().getAttribute('aria-describedby')).toBe('signup-terms-notice');
	});
});
