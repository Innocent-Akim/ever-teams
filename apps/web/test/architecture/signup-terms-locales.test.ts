import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createTranslator } from 'next-intl';

/**
 * The sentence of the last sign-up step that names the Terms and the privacy policy, in the 13 languages of the app.
 * It goes through the real message parser: an apostrophe right before a link ("dell'<privacy>") would otherwise hide
 * the link and print its tag.
 */
const LOCALES_DIRECTORY = resolve(__dirname, '../../locales');

type TSignUpMessages = { TERMS_NOTICE: string; TERMS_ONLY_NOTICE: string };

const localeFiles = readdirSync(LOCALES_DIRECTORY).filter((file) => file.endsWith('.json'));
const translatedLocaleFiles = localeFiles.filter((file) => file !== 'en.json');

function signUpMessagesOf(file: string): TSignUpMessages {
	const content = readFileSync(resolve(LOCALES_DIRECTORY, file), 'utf8');
	const parsed = JSON.parse(content) as { auth: { signUp: TSignUpMessages } };
	return parsed.auth.signUp;
}

/** The sentence as shown, and the words each link carries. */
function readSentence(file: string, key: keyof TSignUpMessages) {
	const links: Record<string, string> = {};
	// The parser hands the words of a link over as a list, whatever its type says
	const noteLink = (document: string) => (words: string) => {
		links[document] = String(words);
		return links[document];
	};
	const locale = file.replace('.json', '');
	const t = createTranslator({ locale, messages: signUpMessagesOf(file) });
	const sentence = t.markup(key, { terms: noteLink('terms'), privacy: noteLink('privacy') });
	return { sentence, links };
}

describe('translations of the Terms sentence of the sign-up', () => {
	it('covers the 13 languages of the app', () => {
		expect(localeFiles).toHaveLength(13);
	});

	it.each(localeFiles)('links the Terms and the privacy policy in %s', (file) => {
		const { sentence, links } = readSentence(file, 'TERMS_NOTICE');

		expect(Object.keys(links).sort()).toEqual(['privacy', 'terms']);
		expect(links.terms.trim()).toBeTruthy();
		expect(links.privacy.trim()).toBeTruthy();
		expect(sentence).not.toMatch(/[<>]|''/);
	});

	it.each(localeFiles)('links the Terms alone in %s when there is no privacy policy', (file) => {
		const both = readSentence(file, 'TERMS_NOTICE');
		const { sentence, links } = readSentence(file, 'TERMS_ONLY_NOTICE');

		expect(links).toEqual({ terms: both.links.terms });
		expect(sentence).not.toContain(both.links.privacy);
		expect(sentence).not.toMatch(/[<>]|''/);
	});

	it.each(translatedLocaleFiles)('is translated in %s', (file) => {
		const english = signUpMessagesOf('en.json');
		const messages = signUpMessagesOf(file);

		expect(messages.TERMS_NOTICE).not.toBe(english.TERMS_NOTICE);
		expect(messages.TERMS_ONLY_NOTICE).not.toBe(english.TERMS_ONLY_NOTICE);
	});
});
