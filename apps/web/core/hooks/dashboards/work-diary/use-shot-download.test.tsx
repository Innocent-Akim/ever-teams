/** @jest-environment jsdom */

import { act, renderHook } from '@testing-library/react';
import type { ImageDownloadOutcome } from '@/core/lib/utils/download-image';

const mockDownloadImage = jest.fn();
const mockToastWarning = jest.fn();
const mockToastError = jest.fn();

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('sonner', () => ({
	toast: {
		warning: (...args: unknown[]) => mockToastWarning(...args),
		error: (...args: unknown[]) => mockToastError(...args)
	}
}));
jest.mock('@/core/lib/utils/download-image', () => ({
	downloadImage: (...args: unknown[]) => mockDownloadImage(...args)
}));

import { useShotDownload } from './use-shot-download';

const REQUEST = { url: 'https://shots.example/capture.png', fileStem: 'screenshot-Jane-2026-11-09-0910' };

function settledWith(outcome: ImageDownloadOutcome) {
	mockDownloadImage.mockResolvedValue(outcome);
}

describe('useShotDownload', () => {
	it('hands the request to the download and says nothing when the file was saved', async () => {
		settledWith('saved');
		const { result } = renderHook(() => useShotDownload());

		await act(async () => {
			await result.current.download(REQUEST);
		});

		expect(mockDownloadImage).toHaveBeenCalledWith(REQUEST);
		expect(mockToastWarning).not.toHaveBeenCalled();
		expect(mockToastError).not.toHaveBeenCalled();
		expect(result.current.isDownloading).toBe(false);
	});

	it('tells the person the image opened in a tab when the host refused the read', async () => {
		settledWith('opened');
		const { result } = renderHook(() => useShotDownload());

		await act(async () => {
			await result.current.download(REQUEST);
		});

		expect(mockToastWarning).toHaveBeenCalledWith('dashboard.timesheets.diary.DOWNLOAD_OPENED');
		expect(mockToastError).not.toHaveBeenCalled();
	});

	it('tells the person it failed when the image could not be saved or opened', async () => {
		settledWith('failed');
		const { result } = renderHook(() => useShotDownload());

		await act(async () => {
			await result.current.download(REQUEST);
		});

		expect(mockToastError).toHaveBeenCalledWith('dashboard.timesheets.diary.DOWNLOAD_FAILED');
		expect(mockToastWarning).not.toHaveBeenCalled();
	});

	it('treats a download that throws as a failure and is ready again after it', async () => {
		mockDownloadImage.mockRejectedValue(new Error('The disk is full'));
		const { result } = renderHook(() => useShotDownload());

		await act(async () => {
			await result.current.download(REQUEST);
		});

		expect(mockToastError).toHaveBeenCalledWith('dashboard.timesheets.diary.DOWNLOAD_FAILED');
		expect(result.current.isDownloading).toBe(false);
	});

	it('is busy while the image is read, and ignores a second click until it is done', async () => {
		let finish: (outcome: ImageDownloadOutcome) => void = () => undefined;
		mockDownloadImage.mockReturnValue(
			new Promise<ImageDownloadOutcome>((resolve) => {
				finish = resolve;
			})
		);
		const { result } = renderHook(() => useShotDownload());

		let firstClick: Promise<void> = Promise.resolve();
		act(() => {
			firstClick = result.current.download(REQUEST);
		});
		expect(result.current.isDownloading).toBe(true);

		await act(async () => {
			await result.current.download(REQUEST);
		});
		expect(mockDownloadImage).toHaveBeenCalledTimes(1);

		await act(async () => {
			finish('saved');
			await firstClick;
		});
		expect(result.current.isDownloading).toBe(false);
	});
});
