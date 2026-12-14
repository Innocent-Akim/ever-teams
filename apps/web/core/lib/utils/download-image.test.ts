/** @jest-environment jsdom */

const mockDownloadBlob = jest.fn();
jest.mock('@/core/lib/utils/dashboard-export', () => ({
	...jest.requireActual('@/core/lib/utils/dashboard-export'),
	downloadBlob: (...args: unknown[]) => mockDownloadBlob(...args)
}));

import {
	IMAGE_READ_TIMEOUT_MS,
	downloadImage,
	imageExtensionOf,
	screenshotFileStemOf,
	type ImageDownloadOutcome
} from './download-image';

const TAKEN_AT = new Date(2026, 10, 9, 9, 10);
const IMAGE_URL = 'https://shots.example/team/capture.png?signature=abc';

const mockFetch = jest.fn();
const mockOpen = jest.fn();
const originalFetch = globalThis.fetch;
const originalOpen = window.open;

function answerOf({ ok = true, type = 'image/png' }: { ok?: boolean; type?: string } = {}) {
	const blob = new Blob(['pixels'], { type });
	return { ok, blob: async () => blob };
}

function newTab() {
	return { opener: 'the app' } as unknown as Window;
}

function neverEndsUntilAborted<Value>(signal: AbortSignal | null | undefined) {
	return new Promise<Value>((_resolve, reject) => {
		signal?.addEventListener('abort', () => reject(new DOMException('The operation was aborted', 'AbortError')));
	});
}

function hostThatNeverAnswers(_url: string, init?: RequestInit) {
	return neverEndsUntilAborted<Response>(init?.signal);
}

function hostThatStallsTheBody(_url: string, init?: RequestInit) {
	return Promise.resolve({ ok: true, blob: () => neverEndsUntilAborted<Blob>(init?.signal) });
}

function startDownload() {
	const download: { outcome?: ImageDownloadOutcome } = {};
	const pending = downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });
	void pending.then((outcome) => {
		download.outcome = outcome;
	});
	return download;
}

beforeEach(() => {
	globalThis.fetch = mockFetch as unknown as typeof fetch;
	window.open = mockOpen as unknown as typeof window.open;
});

afterEach(() => {
	globalThis.fetch = originalFetch;
	window.open = originalOpen;
	jest.useRealTimers();
});

describe('screenshotFileStemOf', () => {
	it('is the member and the local day and time of the capture, with no colon', () => {
		expect(screenshotFileStemOf('Jane Doe', TAKEN_AT)).toBe('screenshot-Jane-Doe-2026-11-09-0910');
	});

	it('pads the hour and the minutes', () => {
		const earlyMorning = new Date(2026, 0, 2, 3, 4);
		expect(screenshotFileStemOf('Jane', earlyMorning)).toBe('screenshot-Jane-2026-01-02-0304');
	});

	it('leaves the member out when there is no name', () => {
		expect(screenshotFileStemOf(null, TAKEN_AT)).toBe('screenshot-2026-11-09-0910');
		expect(screenshotFileStemOf('', TAKEN_AT)).toBe('screenshot-2026-11-09-0910');
	});

	it('leaves the member out when nothing of the name can be kept', () => {
		expect(screenshotFileStemOf(' /:*? ', TAKEN_AT)).toBe('screenshot-2026-11-09-0910');
	});

	it('drops path separators and control characters, so a name cannot leave the downloads folder', () => {
		expect(screenshotFileStemOf('../../etc/passwd', TAKEN_AT)).toBe('screenshot-etc-passwd-2026-11-09-0910');
		expect(screenshotFileStemOf('Jane\u0000\nDoe\\Smith', TAKEN_AT)).toBe(
			'screenshot-Jane-Doe-Smith-2026-11-09-0910'
		);
	});

	it('keeps letters of every alphabet', () => {
		const stem = screenshotFileStemOf('Kabila Mwamba 東京', TAKEN_AT);
		expect(stem).toBe('screenshot-Kabila-Mwamba-東京-2026-11-09-0910');
	});

	it('leaves the time out when the capture has no valid date', () => {
		expect(screenshotFileStemOf('Jane', new Date(Number.NaN))).toBe('screenshot-Jane');
	});
});

describe('imageExtensionOf', () => {
	it('follows the type of the answer', () => {
		expect(imageExtensionOf('image/jpeg', 'https://shots.example/capture.png')).toBe('jpg');
		expect(imageExtensionOf('image/webp', 'https://shots.example/capture')).toBe('webp');
	});

	it('reads the type without its parameters, in any case', () => {
		expect(imageExtensionOf('Image/PNG; charset=binary', 'https://shots.example/capture')).toBe('png');
	});

	it('follows the end of the address when the type says nothing', () => {
		expect(imageExtensionOf('', 'https://shots.example/a/capture.JPEG?signature=abc')).toBe('jpeg');
		expect(imageExtensionOf('application/octet-stream', 'https://shots.example/capture.gif')).toBe('gif');
	});

	it('is png when neither the type nor the address names an image format', () => {
		expect(imageExtensionOf('', 'https://shots.example/capture')).toBe('png');
		expect(imageExtensionOf('', 'https://shots.example/capture.exe')).toBe('png');
		expect(imageExtensionOf('', 'not an address')).toBe('png');
	});
});

describe('downloadImage', () => {
	it('saves the image under the name asked for, with the extension of the answer', async () => {
		mockFetch.mockResolvedValue(answerOf({ type: 'image/jpeg' }));

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot-Jane-2026-11-09-0910' });

		expect(outcome).toBe('saved');
		expect(mockDownloadBlob).toHaveBeenCalledTimes(1);
		const [blob, fileName] = mockDownloadBlob.mock.calls[0];
		expect(blob).toBeInstanceOf(Blob);
		expect(fileName).toBe('screenshot-Jane-2026-11-09-0910.jpg');
		expect(mockOpen).not.toHaveBeenCalled();
	});

	it('asks the host for the image without a credential, without telling who asks, and not from the cache', async () => {
		mockFetch.mockResolvedValue(answerOf());

		await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(mockFetch).toHaveBeenCalledWith(IMAGE_URL, {
			credentials: 'omit',
			referrerPolicy: 'no-referrer',
			cache: 'no-store',
			signal: expect.any(AbortSignal)
		});
	});

	it('opens the image in a new tab when the host never answers, once the deadline is over', async () => {
		jest.useFakeTimers();
		mockFetch.mockImplementation(hostThatNeverAnswers);
		mockOpen.mockReturnValue(newTab());

		const download = startDownload();
		await jest.advanceTimersByTimeAsync(IMAGE_READ_TIMEOUT_MS - 1);
		expect(download.outcome).toBeUndefined();
		await jest.advanceTimersByTimeAsync(1);

		expect(download.outcome).toBe('opened');
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('opens the image in a new tab when the host stops sending the image, once the deadline is over', async () => {
		jest.useFakeTimers();
		mockFetch.mockImplementation(hostThatStallsTheBody);
		mockOpen.mockReturnValue(newTab());

		const download = startDownload();
		await jest.advanceTimersByTimeAsync(IMAGE_READ_TIMEOUT_MS);

		expect(download.outcome).toBe('opened');
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('fails when the host never answers and the browser blocks the new tab', async () => {
		jest.useFakeTimers();
		mockFetch.mockImplementation(hostThatNeverAnswers);
		mockOpen.mockReturnValue(null);

		const download = startDownload();
		await jest.advanceTimersByTimeAsync(IMAGE_READ_TIMEOUT_MS);

		expect(download.outcome).toBe('failed');
	});

	it('leaves no timer running once the image is read', async () => {
		jest.useFakeTimers();
		mockFetch.mockResolvedValue(answerOf());

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(outcome).toBe('saved');
		expect(jest.getTimerCount()).toBe(0);
	});

	it('saves an image a host serves without a type, with the extension of its address', async () => {
		mockFetch.mockResolvedValue(answerOf({ type: '' }));

		const outcome = await downloadImage({ url: 'https://shots.example/capture.webp', fileStem: 'screenshot' });

		expect(outcome).toBe('saved');
		expect(mockDownloadBlob.mock.calls[0][1]).toBe('screenshot.webp');
	});

	it('opens the image in a new tab when the host refuses the read, and detaches it from the app', async () => {
		const tab = newTab();
		mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
		mockOpen.mockReturnValue(tab);

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(outcome).toBe('opened');
		expect(mockOpen).toHaveBeenCalledWith(IMAGE_URL, '_blank');
		expect(tab.opener).toBeNull();
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('opens the image in a new tab when the host answers with an error', async () => {
		mockFetch.mockResolvedValue(answerOf({ ok: false }));
		mockOpen.mockReturnValue(newTab());

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(outcome).toBe('opened');
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('never saves a page or a document as an image', async () => {
		mockFetch.mockResolvedValue(answerOf({ type: 'text/html' }));
		mockOpen.mockReturnValue(newTab());

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(outcome).toBe('opened');
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('fails when the read is refused and the browser blocks the new tab', async () => {
		mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
		mockOpen.mockReturnValue(null);

		const outcome = await downloadImage({ url: IMAGE_URL, fileStem: 'screenshot' });

		expect(outcome).toBe('failed');
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('reads and opens nothing but a web address', async () => {
		const outcome = await downloadImage({ url: 'javascript:alert(1)', fileStem: 'screenshot' });

		expect(outcome).toBe('failed');
		expect(mockFetch).not.toHaveBeenCalled();
		expect(mockOpen).not.toHaveBeenCalled();
		expect(mockDownloadBlob).not.toHaveBeenCalled();
	});

	it('reads nothing when the address is empty', async () => {
		const outcome = await downloadImage({ url: '', fileStem: 'screenshot' });

		expect(outcome).toBe('failed');
		expect(mockFetch).not.toHaveBeenCalled();
	});
});
