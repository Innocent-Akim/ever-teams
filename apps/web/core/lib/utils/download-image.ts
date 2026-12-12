import { isWebUrl } from '@/core/lib/utils/chat-attachments';
import { downloadBlob, localDayKeyOf } from '@/core/lib/utils/dashboard-export';
import { fileNameStemOf } from '@/core/lib/utils/workspace-data-export';

export type ImageDownloadOutcome = 'saved' | 'opened' | 'failed';

export interface ImageDownloadRequest {
	url: string;
	fileStem: string;
}

/** One deadline for the answer and for the whole image: a host that stalls must not keep the button busy for good. */
export const IMAGE_READ_TIMEOUT_MS = 30_000;

const SCREENSHOT_PREFIX = 'screenshot';
const DEFAULT_EXTENSION = 'png';

const EXTENSION_BY_TYPE = new Map<string, string>([
	['image/png', 'png'],
	['image/jpeg', 'jpg'],
	['image/webp', 'webp'],
	['image/gif', 'gif'],
	['image/avif', 'avif']
]);

const URL_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif']);

const UNTYPED_BLOB_TYPES = new Set(['', 'application/octet-stream']);

function mediaTypeOf(contentType: string) {
	const [mediaType = ''] = contentType.split(';');
	return mediaType.trim().toLowerCase();
}

function urlExtensionOf(url: string) {
	let pathname = '';
	try {
		pathname = new URL(url).pathname;
	} catch {
		return null;
	}
	const dotIndex = pathname.lastIndexOf('.');
	if (dotIndex < 0) {
		return null;
	}
	const extension = pathname.slice(dotIndex + 1).toLowerCase();
	if (URL_EXTENSIONS.has(extension)) {
		return extension;
	}
	return null;
}

export function imageExtensionOf(contentType: string, url: string) {
	const fromType = EXTENSION_BY_TYPE.get(mediaTypeOf(contentType));
	if (fromType) {
		return fromType;
	}
	const fromUrl = urlExtensionOf(url);
	if (fromUrl) {
		return fromUrl;
	}
	return DEFAULT_EXTENSION;
}

function twoDigits(value: number) {
	return String(value).padStart(2, '0');
}

function captureStampOf(takenAt: Date) {
	const isValid = !Number.isNaN(takenAt.getTime());
	if (!isValid) {
		return '';
	}
	const day = localDayKeyOf(takenAt);
	const hours = twoDigits(takenAt.getHours());
	const minutes = twoDigits(takenAt.getMinutes());
	return `${day}-${hours}${minutes}`;
}

export function screenshotFileStemOf(memberName: string | null, takenAt: Date) {
	const parts = [SCREENSHOT_PREFIX];
	const memberStem = fileNameStemOf(memberName ?? '', '');
	if (memberStem) {
		parts.push(memberStem);
	}
	const stamp = captureStampOf(takenAt);
	if (stamp) {
		parts.push(stamp);
	}
	return parts.join('-');
}

/** Hosts often serve an image with no type or a generic one, so only a type that names something else is refused. */
function isImageBlob(blob: Blob) {
	const mediaType = mediaTypeOf(blob.type);
	if (UNTYPED_BLOB_TYPES.has(mediaType)) {
		return true;
	}
	return mediaType.startsWith('image/');
}

async function imageBlobOf(url: string) {
	const deadline = new AbortController();
	const timer = setTimeout(() => deadline.abort(), IMAGE_READ_TIMEOUT_MS);
	try {
		// The viewer already loaded this address as a plain image: a cached copy has no CORS headers and would fail the read.
		const response = await fetch(url, {
			credentials: 'omit',
			referrerPolicy: 'no-referrer',
			cache: 'no-store',
			signal: deadline.signal
		});
		if (!response.ok) {
			return null;
		}
		const blob = await response.blob();
		if (!isImageBlob(blob)) {
			return null;
		}
		return blob;
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}

function openInNewTab(url: string) {
	const tab = window.open(url, '_blank');
	if (!tab) {
		return false;
	}
	tab.opener = null;
	return true;
}

/** A host without CORS headers cannot be read from this page: its image opens in a tab for the browser's own save. */
export async function downloadImage({ url, fileStem }: ImageDownloadRequest): Promise<ImageDownloadOutcome> {
	if (!isWebUrl(url)) {
		return 'failed';
	}
	const blob = await imageBlobOf(url);
	if (blob) {
		const extension = imageExtensionOf(blob.type, url);
		downloadBlob(blob, `${fileStem}.${extension}`);
		return 'saved';
	}
	if (openInNewTab(url)) {
		return 'opened';
	}
	return 'failed';
}
