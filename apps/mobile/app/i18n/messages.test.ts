import { createTranslator } from 'use-intl/core';
import { messagesByLocale, SUPPORTED_LOCALES } from './messages';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, path = ''): Array<[string, string]> {
	return Object.entries(tree).flatMap(([key, value]) => {
		const keyPath = path ? `${path}.${key}` : key;
		if (typeof value === 'string') {
			return [[keyPath, value] as [string, string]];
		}
		return leaves(value, keyPath);
	});
}

// A brace after a plural form (one {...}, =0 {...}) opens the text of that form, never a placeholder
function placeholdersOf(message: string): string[] {
	const names = [...message.matchAll(/(?<!(?:zero|one|two|few|many|other|=\d+)\s*)\{(\w+)/g)].map(
		(match) => match[1]
	);
	return [...new Set(names)].sort();
}

// The links of a message: <terms>Terms of service</terms> gives terms
function tagsOf(message: string): string[] {
	const names = [...message.matchAll(/<(\w+)>/g)].map((match) => match[1]);
	return [...new Set(names)].sort();
}

function tagValuesOf(message: string, onDrawn: (name: string) => void = () => undefined) {
	const drawTag = (name: string) => (words: string) => {
		onDrawn(name);
		return words;
	};
	return Object.fromEntries(tagsOf(message).map((name) => [name, drawTag(name)]));
}

const english = new Map(leaves(messagesByLocale.en as Tree));
const otherLocales = SUPPORTED_LOCALES.filter((locale) => locale !== 'en');

describe('the messages', () => {
	it.each(otherLocales)('of %s have exactly the English keys', (locale) => {
		const keys = leaves(messagesByLocale[locale] as Tree).map(([key]) => key);

		const missing = [...english.keys()].filter((key) => !keys.includes(key));
		const extra = keys.filter((key) => !english.has(key));

		expect({ missing, extra }).toEqual({ missing: [], extra: [] });
	});

	it.each(otherLocales)('of %s keep the placeholders of the English ones', (locale) => {
		const different = leaves(messagesByLocale[locale] as Tree).filter(([key, message]) => {
			const englishMessage = english.get(key) ?? '';
			return placeholdersOf(message).join() !== placeholdersOf(englishMessage).join();
		});

		expect(different).toEqual([]);
	});

	it.each(SUPPORTED_LOCALES)('of %s are never empty', (locale) => {
		const empty = leaves(messagesByLocale[locale] as Tree).filter(([, message]) => message.trim() === '');

		expect(empty).toEqual([]);
	});

	// An apostrophe next to a brace makes ICU print the placeholder as text: Started at '{time}' shows {time}
	it.each(SUPPORTED_LOCALES)('of %s quote no placeholder', (locale) => {
		const quoting = leaves(messagesByLocale[locale] as Tree).filter(([, message]) => /'[{}]|[{}]'/.test(message));

		expect(quoting).toEqual([]);
	});

	it.each(SUPPORTED_LOCALES)('of %s are valid ICU messages', (locale) => {
		const errors: string[] = [];
		const t = createTranslator({
			locale,
			messages: messagesByLocale[locale],
			onError: (error) => errors.push(error.message)
		});

		for (const [key, message] of leaves(messagesByLocale[locale] as Tree)) {
			const values = Object.fromEntries(placeholdersOf(message).map((name) => [name, 'x']));
			t.markup(key as Parameters<typeof t>[0], { ...values, ...tagValuesOf(message) });
		}

		expect(errors).toEqual([]);
	});

	// An apostrophe right before a tag makes ICU print the tag as text: the link is there in the file, never on screen
	it.each(SUPPORTED_LOCALES)('of %s draw every link of the English ones', (locale) => {
		const t = createTranslator({ locale, messages: messagesByLocale[locale] });
		const withLinks = [...english].filter(([, message]) => tagsOf(message).length > 0);

		const incomplete = withLinks.filter(([key, message]) => {
			const drawn = new Set<string>();
			t.markup(
				key as Parameters<typeof t>[0],
				tagValuesOf(message, (name) => drawn.add(name))
			);
			return drawn.size < tagsOf(message).length;
		});

		expect(incomplete.map(([key]) => key)).toEqual([]);
	});
});
