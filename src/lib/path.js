export const path = {
	create_account: '/create-account',
	login: '/login',
	forgot_password: '/forgot-password',
	home: '/workspace'
};

import { getPortalContext } from './portal-context';

const ROOT_SEGMENTS = new Set([
	'',
	'_app',
	'favicon.ico',
	'login',
	'register',
	'robots.txt',
	'workspace'
]);

export function localizeHref(href) {
	if (typeof document === 'undefined' || typeof href !== 'string') return href;
	if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return href;

	let url;
	try {
		url = new URL(href, window.location.origin);
	} catch {
		return href;
	}

	if (url.origin !== window.location.origin) return href;

	const firstSegment = url.pathname.split('/').filter(Boolean)[0] ?? '';
	if (!ROOT_SEGMENTS.has(firstSegment)) return href;

	const slug = getPortalContext() || '';
	if (!slug || slug === 'workspace') return href;

	return `/${encodeURIComponent(slug)}${url.pathname}${url.search}${url.hash}`;
}
