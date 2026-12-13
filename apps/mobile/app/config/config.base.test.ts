const SETTINGS = ['TERMS_LINK', 'PRIVACY_POLICY_LINK'] as const;

type Settings = Partial<Record<(typeof SETTINGS)[number], string>>;

function brandingWith(settings: Settings) {
	for (const name of SETTINGS) {
		Reflect.deleteProperty(process.env, name);
	}
	Object.assign(process.env, settings);

	let config: typeof import('./config.base') | undefined;
	jest.isolateModules(() => {
		config = jest.requireActual('./config.base');
	});
	return config?.default.branding;
}

describe('the Terms and privacy links of the branding', () => {
	const initialEnv = { ...process.env };

	afterEach(() => {
		process.env = { ...initialEnv };
	});

	it("are Ever's until the deployment sets its own", () => {
		expect(brandingWith({ TERMS_LINK: '' })).toMatchObject({
			termsLink: 'https://ever.team/tos',
			privacyPolicyLink: 'https://ever.team/privacy'
		});
	});

	it('are the ones the deployment sets', () => {
		const settings = {
			TERMS_LINK: 'https://example.com/terms',
			PRIVACY_POLICY_LINK: 'https://example.com/privacy'
		};

		expect(brandingWith(settings)).toMatchObject({
			termsLink: 'https://example.com/terms',
			privacyPolicyLink: 'https://example.com/privacy'
		});
	});

	it('are turned off by the value none', () => {
		expect(brandingWith({ TERMS_LINK: 'none', PRIVACY_POLICY_LINK: ' None ' })).toMatchObject({
			termsLink: '',
			privacyPolicyLink: ''
		});
	});
});
