import BaseConfig, { legalLinksFrom } from './config.base';

describe('the Terms and privacy links of the branding', () => {
	it("are Ever's until the deployment sets its own", () => {
		expect(legalLinksFrom({ termsLink: '', privacyPolicyLink: undefined })).toEqual({
			termsLink: 'https://ever.team/tos',
			privacyPolicyLink: 'https://ever.team/privacy'
		});
	});

	it('are the ones the deployment sets', () => {
		const settings = {
			termsLink: 'https://example.com/terms',
			privacyPolicyLink: 'https://example.com/privacy'
		};

		expect(legalLinksFrom(settings)).toEqual(settings);
	});

	it('are turned off by the value none', () => {
		expect(legalLinksFrom({ termsLink: 'none', privacyPolicyLink: ' None ' })).toEqual({
			termsLink: '',
			privacyPolicyLink: ''
		});
	});

	it('are read from TERMS_LINK and PRIVACY_POLICY_LINK', () => {
		const links = legalLinksFrom({
			termsLink: process.env.TERMS_LINK,
			privacyPolicyLink: process.env.PRIVACY_POLICY_LINK
		});

		expect(BaseConfig.branding).toMatchObject(links);
	});
});
