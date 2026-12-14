'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { downloadImage, type ImageDownloadOutcome, type ImageDownloadRequest } from '@/core/lib/utils/download-image';

async function outcomeOf(request: ImageDownloadRequest): Promise<ImageDownloadOutcome> {
	try {
		return await downloadImage(request);
	} catch {
		return 'failed';
	}
}

export function useShotDownload() {
	const t = useTranslations();
	const [isDownloading, setIsDownloading] = useState(false);

	const download = useCallback(
		async (request: ImageDownloadRequest) => {
			if (isDownloading) {
				return;
			}
			setIsDownloading(true);
			const outcome = await outcomeOf(request);
			setIsDownloading(false);
			if (outcome === 'opened') {
				toast.warning(t('dashboard.timesheets.diary.DOWNLOAD_OPENED'));
			}
			if (outcome === 'failed') {
				toast.error(t('dashboard.timesheets.diary.DOWNLOAD_FAILED'));
			}
		},
		[isDownloading, t]
	);

	return { download, isDownloading };
}
