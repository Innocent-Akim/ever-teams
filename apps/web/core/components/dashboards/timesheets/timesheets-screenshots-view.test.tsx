/** @jest-environment jsdom */
import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { SheetMember } from '@/core/lib/utils/dashboards/timesheets';
import type { DiarySlot } from '@/core/lib/utils/dashboards/work-diary';
import { TimesheetsScreenshotsView } from './timesheets-screenshots-view';

const mockSlot: DiarySlot = {
	id: 'slot-of-alice',
	start: new Date(2026, 10, 9, 9, 0),
	end: new Date(2026, 10, 9, 9, 10),
	seconds: 600,
	activityPercent: null,
	shots: []
};

const mockDiaryState = {
	diary: { hours: [], seconds: 0, slotCount: 0, shotCount: 0, activityPercent: null },
	activities: [],
	isLoading: false,
	isError: false,
	isAppsLoading: false,
	refetch: jest.fn()
};

jest.mock('next-intl', () => ({
	useTranslations: () => (key: string) => key,
	useLocale: () => 'en'
}));
jest.mock('@/core/hooks/dashboards/work-diary/use-work-diary-day', () => ({
	useWorkDiaryDay: () => mockDiaryState
}));
jest.mock('@/core/components/dashboards/kit/dashboard-states', () => ({ DashboardErrorNotice: () => null }));
jest.mock('@/core/components/dashboards/kit/member-cell', () => ({
	MemberCell: ({ name }: { name: string }) => <span>{name}</span>
}));
jest.mock('@/core/components/dashboards/work-diary/diary-day-strip', () => ({
	DiaryDayStrip: () => null,
	DiaryDayStripSkeleton: () => null
}));
jest.mock('@/core/components/dashboards/work-diary/diary-hours', () => ({
	DiaryHoursSkeleton: () => null,
	diaryMetaOf: () => '',
	DiaryBody: ({ onOpen }: { onOpen: (slot: DiarySlot) => void }) => (
		<button type="button" onClick={() => onOpen(mockSlot)}>
			open the slot
		</button>
	)
}));
jest.mock('@/core/components/dashboards/work-diary/diary-slot-sheet', () => ({
	DiarySlotSheet: ({
		slot,
		memberName,
		isOpen
	}: {
		slot: DiarySlot | null;
		memberName: string | null;
		isOpen: boolean;
	}) => (
		<div
			data-testid="slot-sheet"
			data-open={String(isOpen)}
			data-slot={slot?.id ?? ''}
			data-member={memberName ?? ''}
		/>
	)
}));
jest.mock('./timesheets-member-rail', () => ({
	memberNameOrFallback: (member: { name: string }, fallback: string) => member.name || fallback,
	TimesheetsMemberRail: () => null,
	TimesheetsMemberPicker: () => null,
	TimesheetsMemberRailSkeleton: () => null
}));
jest.mock('./timesheets-sheet-view', () => ({ RAIL_CELL: '', SHEET_HEADER: '', WITH_RAIL: '' }));

const PERIOD = { from: new Date(2026, 10, 9), to: new Date(2026, 10, 15) };

function memberOf(id: string, name: string): SheetMember {
	return { id, name, imageUrl: null, totalSeconds: 3600, logs: [], status: null };
}

const ALICE = memberOf('alice', 'Alice');
const BOB = memberOf('bob', 'Bob');
const CAROL = memberOf('carol', 'Carol');
const ADAM = memberOf('adam', 'Adam');

function viewOf(members: SheetMember[]): ReactNode {
	return (
		<TimesheetsScreenshotsView
			period={PERIOD}
			members={members}
			ownEmployeeId={null}
			preferredEmployeeId={null}
			teamId="team-1"
			emptyContent={<p>nobody</p>}
		/>
	);
}

function openTheSlot() {
	fireEvent.click(screen.getByRole('button', { name: 'open the slot' }));
}

function sheet() {
	return screen.getByTestId('slot-sheet');
}

describe('TimesheetsScreenshotsView slot sheet', () => {
	it('opens the sheet of the slot with the name of the member shown', () => {
		render(viewOf([ALICE, BOB]));

		openTheSlot();

		expect(sheet().getAttribute('data-open')).toBe('true');
		expect(sheet().getAttribute('data-slot')).toBe('slot-of-alice');
		expect(sheet().getAttribute('data-member')).toBe('Alice');
	});

	it('closes the sheet when a refresh drops the member it was opened for, so the screenshot is never saved under another name', () => {
		const { rerender } = render(viewOf([ALICE, BOB]));
		openTheSlot();

		rerender(viewOf([BOB]));

		expect(sheet().getAttribute('data-open')).toBe('false');
	});

	it('closes the sheet when a refresh brings in a member who sorts first and takes the place of the one shown', () => {
		const { rerender } = render(viewOf([ALICE, BOB]));
		openTheSlot();

		rerender(viewOf([ADAM, ALICE, BOB]));

		expect(sheet().getAttribute('data-open')).toBe('false');
	});

	it('stays closed when the member comes back in a later refresh', () => {
		const { rerender } = render(viewOf([ALICE, BOB]));
		openTheSlot();
		rerender(viewOf([BOB]));

		rerender(viewOf([ALICE, BOB]));

		expect(sheet().getAttribute('data-open')).toBe('false');
	});

	it('keeps the sheet open when a refresh changes the list but not the member shown', () => {
		const { rerender } = render(viewOf([ALICE, BOB]));
		openTheSlot();

		rerender(viewOf([ALICE, BOB, CAROL]));

		expect(sheet().getAttribute('data-open')).toBe('true');
		expect(sheet().getAttribute('data-member')).toBe('Alice');
	});
});
