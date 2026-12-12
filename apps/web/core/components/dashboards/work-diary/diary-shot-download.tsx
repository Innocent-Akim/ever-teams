'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/core/components/duplicated-components/_button';
import { Download, Loader } from '@/core/components/icons';
import { useShotDownload } from '@/core/hooks/dashboards/work-diary/use-shot-download';
import { cn } from '@/core/lib/helpers';
import { screenshotFileStemOf } from '@/core/lib/utils/download-image';

const TOUCH_SIZE = 'max-lg:size-11';

/** The button sits over the screenshot link: a busy button that let the pointer through would open the image on a click. */
const KEEPS_POINTER_WHILE_BUSY = 'aria-disabled:pointer-events-auto aria-disabled:active:translate-y-0';

/** The outline button's tints are see-through: on a screenshot every state keeps the opaque card surface. */
const OVER_IMAGE_SURFACE =
	'bg-card shadow-sm shadow-black/10 hover:bg-card not-aria-disabled:hover:ring-foreground/25 dark:bg-card dark:hover:bg-card dark:not-aria-disabled:hover:ring-foreground/30';

export function DiaryShotDownload({
	url,
	memberName,
	takenAt,
	className
}: Readonly<{ url: string; memberName: string | null; takenAt: Date; className?: string }>) {
	const t = useTranslations();
	const { download, isDownloading } = useShotDownload();
	const label = t('dashboard.timesheets.diary.DOWNLOAD_SHOT');

	const handleClick = () => {
		const fileStem = screenshotFileStemOf(memberName, takenAt);
		void download({ url, fileStem });
	};

	return (
		<Button
			type="button"
			variant="outline"
			size="icon"
			aria-label={label}
			aria-busy={isDownloading}
			aria-disabled={isDownloading}
			onClick={handleClick}
			className={cn(OVER_IMAGE_SURFACE, TOUCH_SIZE, KEEPS_POINTER_WHILE_BUSY, className)}
		>
			{isDownloading && <Loader className="animate-spin" />}
			{!isDownloading && <Download />}
		</Button>
	);
}
