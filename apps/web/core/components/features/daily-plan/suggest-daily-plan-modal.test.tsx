/** @jest-environment jsdom */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { HAS_SEEN_DAILY_PLAN_SUGGESTION_MODAL } from '@/core/constants/config/constants';
import { SuggestDailyPlanModal } from './suggest-daily-plan-modal';

let mockActiveTeam: { name: string; requirePlanToTrack: boolean } | undefined;

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

jest.mock('next/navigation', () => ({ usePathname: () => '/team/tasks' }));

jest.mock('jotai', () => ({ ...jest.requireActual('jotai'), useAtomValue: () => mockActiveTeam }));

jest.mock('@/core/stores', () => ({ activeTeamState: 'active-team' }));

jest.mock('@/core/hooks/timer', () => ({ useTimerPlanStatus: () => ({ hasPlan: undefined }) }));

jest.mock('@/core/hooks/queries/user-user.query', () => ({
	useUserQuery: () => ({ data: { id: 'user-1', name: 'Marie' } })
}));

jest.mock('@/core/components/common/entity-tile', () => ({ EntityTile: () => null }));

jest.mock('@/core/components/common/value-glyphs', () => ({
	HueIconTile: ({ children }: { children: React.ReactNode }) => <span>{children}</span>
}));

jest.mock('@/core/components/projects/project-cells', () => ({ teamImageOf: () => undefined }));

jest.mock('@/core/components/common/app-dialog', () => ({
	APP_DIALOG_BODY: 'body',
	APP_DIALOG_FOOTER: 'footer',
	AppDialog: ({ open, children }: { open: boolean; children: React.ReactNode }) => {
		if (!open) {
			return null;
		}
		return <div role="dialog">{children}</div>;
	},
	AppDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
	AppDialogHeader: ({ title, onClose }: { title: string; onClose?: () => void }) => (
		<div>
			<h2>{title}</h2>
			{onClose && (
				<button type="button" onClick={onClose}>
					close from the header
				</button>
			)}
		</div>
	)
}));

const mockCloseModal = jest.fn();
const mockPlanDay = jest.fn();

function renderModal() {
	return render(<SuggestDailyPlanModal isOpen closeModal={mockCloseModal} onPlanDay={mockPlanDay} />);
}

describe('SuggestDailyPlanModal', () => {
	beforeEach(() => {
		jest.clearAllMocks();
		localStorage.clear();
		mockActiveTeam = { name: 'Ever Teams', requirePlanToTrack: true };
	});

	it('offers Cancel next to the plan button', () => {
		renderModal();

		expect(screen.getByRole('button', { name: 'common.CANCEL' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'modals.dailyPlan.planMyDay' })).toBeTruthy();
	});

	it('closes without planning when Cancel is pressed', () => {
		renderModal();

		fireEvent.click(screen.getByRole('button', { name: 'common.CANCEL' }));

		expect(mockCloseModal).toHaveBeenCalledTimes(1);
		expect(mockPlanDay).not.toHaveBeenCalled();
	});

	it('leaves the suggestion pending after Cancel, like the header close button', () => {
		const { unmount } = renderModal();
		fireEvent.click(screen.getByRole('button', { name: 'close from the header' }));
		const afterHeaderClose = localStorage.getItem(HAS_SEEN_DAILY_PLAN_SUGGESTION_MODAL);
		unmount();

		renderModal();
		fireEvent.click(screen.getByRole('button', { name: 'common.CANCEL' }));
		const afterCancel = localStorage.getItem(HAS_SEEN_DAILY_PLAN_SUGGESTION_MODAL);

		expect(afterCancel).toBe(afterHeaderClose);
		expect(afterCancel).toBeNull();
		expect(mockCloseModal).toHaveBeenCalledTimes(2);
	});

	it('still plans the day from the plan button', () => {
		renderModal();

		fireEvent.click(screen.getByRole('button', { name: 'modals.dailyPlan.planMyDay' }));

		expect(mockPlanDay).toHaveBeenCalledTimes(1);
		expect(mockCloseModal).toHaveBeenCalledTimes(1);
	});
});
