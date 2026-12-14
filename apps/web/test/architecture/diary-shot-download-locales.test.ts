import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const LOCALES_DIRECTORY = resolve(__dirname, '../../locales');

const DOWNLOAD_KEYS = ['DOWNLOAD_SHOT', 'DOWNLOAD_OPENED', 'DOWNLOAD_FAILED'] as const;

type TLocaleMessages = { dashboard: { timesheets: { diary: Record<string, string> } } };

function readMessages(file: string): TLocaleMessages {
	return JSON.parse(readFileSync(resolve(LOCALES_DIRECTORY, file), 'utf8')) as TLocaleMessages;
}

const localeFiles = readdirSync(LOCALES_DIRECTORY).filter((file) => file.endsWith('.json'));
const translatedLocaleFiles = localeFiles.filter((file) => file !== 'en.json');
const english = readMessages('en.json').dashboard.timesheets.diary;

describe('work diary screenshot download translations', () => {
	it('covers the thirteen locales of the app', () => {
		expect(localeFiles).toHaveLength(13);
	});

	it.each(localeFiles)('names the button and both outcomes in %s', (file) => {
		const diary = readMessages(file).dashboard.timesheets.diary;
		for (const key of DOWNLOAD_KEYS) {
			expect(diary[key]).toBeTruthy();
		}
	});

	it.each(translatedLocaleFiles)('says them in the language of %s', (file) => {
		const diary = readMessages(file).dashboard.timesheets.diary;
		for (const key of DOWNLOAD_KEYS) {
			expect(diary[key]).not.toBe(english[key]);
		}
	});
});
