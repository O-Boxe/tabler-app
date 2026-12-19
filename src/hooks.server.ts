import type { Handle } from '@sveltejs/kit/hooks';

const PORTAL_CONTEXT_COOKIE = 'portal_context';
const ROOT_SLUG = 'workspace';

// These paths belong to the application itself and are never portal slugs.
const RESERVED_ROOT_SEGMENTS = new Set(['_app', 'favicon.ico', 'login', 'register', 'robots.txt']);

export const handle: Handle = async ({ event, resolve }) => {
	const firstSegment = event.url.pathname.split('/').filter(Boolean)[0];

	if (
		!firstSegment ||
		firstSegment === ROOT_SLUG ||
		firstSegment === 'login' ||
		firstSegment === 'register'
	) {
		event.cookies.delete(PORTAL_CONTEXT_COOKIE, { path: '/' });
		return resolve(event);
	}

	if (RESERVED_ROOT_SEGMENTS.has(firstSegment)) {
		return resolve(event);
	}

	const portalSlug = decodeURIComponent(firstSegment);
	event.cookies.set(PORTAL_CONTEXT_COOKIE, portalSlug, {
		path: '/',
		sameSite: 'lax',
		secure: event.url.protocol === 'https:',
		maxAge: 60 * 60 * 24 * 30
	});

	return resolve(event);
};
