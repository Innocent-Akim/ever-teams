/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react';

const mockDownload = jest.fn();
let mockIsDownloading = false;

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('@/core/components/icons', () => {
	const { createElement } = jest.requireActual('react');
	return {
		Download: () => createElement('span', { 'data-testid': 'download-icon' }),
		Loader: () => createElement('span', { 'data-testid': 'loader-icon' })
	};
});
jest.mock('@/core/hooks/dashboards/work-diary/use-shot-download', () => ({
	useShotDownload: () => ({ download: mockDownload, isDownloading: mockIsDownloading })
}));

import { DiaryShotDownload } from './diary-shot-download';

const URL_OF_SHOT = 'https://shots.example/team/capture.png';
const TAKEN_AT = new Date(2026, 10, 9, 9, 10);
const LABEL = 'dashboard.timesheets.diary.DOWNLOAD_SHOT';

beforeEach(() => {
	mockIsDownloading = false;
});

describe('DiaryShotDownload', () => {
	it('is a button named for the action, reachable by keyboard', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane Doe" takenAt={TAKEN_AT} />);

		const button = screen.getByRole('button', { name: LABEL });

		expect(button.getAttribute('type')).toBe('button');
		expect(button.hasAttribute('disabled')).toBe(false);
	});

	it('downloads the screenshot on show under the name of the member and the time of the capture', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane Doe" takenAt={TAKEN_AT} />);

		fireEvent.click(screen.getByRole('button', { name: LABEL }));

		expect(mockDownload).toHaveBeenCalledTimes(1);
		expect(mockDownload).toHaveBeenCalledWith({
			url: URL_OF_SHOT,
			fileStem: 'screenshot-Jane-Doe-2026-11-09-0910'
		});
	});

	it('names the file after the time alone when the member has no name', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName={null} takenAt={TAKEN_AT} />);

		fireEvent.click(screen.getByRole('button', { name: LABEL }));

		expect(mockDownload).toHaveBeenCalledWith({ url: URL_OF_SHOT, fileStem: 'screenshot-2026-11-09-0910' });
	});

	it('reads the screenshot it is given at the click, not the one it was first drawn for', () => {
		const { rerender } = render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);
		const otherUrl = 'https://shots.example/team/other.png';

		rerender(<DiaryShotDownload url={otherUrl} memberName="Jane" takenAt={TAKEN_AT} />);
		fireEvent.click(screen.getByRole('button', { name: LABEL }));

		expect(mockDownload.mock.calls[0][0].url).toBe(otherUrl);
	});

	it('shows the download icon at rest', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		expect(screen.queryByTestId('download-icon')).not.toBeNull();
		expect(screen.queryByTestId('loader-icon')).toBeNull();
	});

	it('shows the loader instead of the download icon while the image is read', () => {
		mockIsDownloading = true;
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		expect(screen.queryByTestId('loader-icon')).not.toBeNull();
		expect(screen.queryByTestId('download-icon')).toBeNull();
	});

	it('shows it is busy while the image is read, and stays focusable', () => {
		mockIsDownloading = true;
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		const button = screen.getByRole('button', { name: LABEL });

		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(button.getAttribute('aria-disabled')).toBe('true');
		expect(button.hasAttribute('disabled')).toBe(false);
	});

	it('keeps the pointer while busy, so a click on it never falls through to the screenshot link below', () => {
		mockIsDownloading = true;
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		const classes = screen.getByRole('button', { name: LABEL }).className.split(' ');

		expect(classes).toContain('aria-disabled:pointer-events-auto');
		expect(classes).not.toContain('aria-disabled:pointer-events-none');
	});

	it('does not react to hover or press while busy, as before it took the pointer', () => {
		mockIsDownloading = true;
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		const classes = screen.getByRole('button', { name: LABEL }).className.split(' ');

		expect(classes).toContain('aria-disabled:active:translate-y-0');
		expect(classes).toContain('not-aria-disabled:hover:ring-foreground/25');
		expect(classes).toContain('dark:not-aria-disabled:hover:ring-foreground/30');
		expect(classes).not.toContain('hover:ring-foreground/25');
		expect(classes).not.toContain('dark:hover:ring-foreground/30');
	});

	it('keeps the card surface in every state, so it reads over any screenshot', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		const classes = screen.getByRole('button', { name: LABEL }).className.split(' ');

		expect(classes).toEqual(
			expect.arrayContaining(['bg-card', 'hover:bg-card', 'dark:bg-card', 'dark:hover:bg-card'])
		);
	});

	it('grows to the 44px touch size below the lg breakpoint', () => {
		render(<DiaryShotDownload url={URL_OF_SHOT} memberName="Jane" takenAt={TAKEN_AT} />);

		const classes = screen.getByRole('button', { name: LABEL }).className.split(' ');

		expect(classes).toContain('max-lg:size-11');
	});

	it('takes its place from the viewer that draws it', () => {
		render(
			<DiaryShotDownload
				url={URL_OF_SHOT}
				memberName="Jane"
				takenAt={TAKEN_AT}
				className="absolute end-2 top-2"
			/>
		);

		const classes = screen.getByRole('button', { name: LABEL }).className.split(' ');

		expect(classes).toEqual(expect.arrayContaining(['absolute', 'end-2', 'top-2']));
	});
});
