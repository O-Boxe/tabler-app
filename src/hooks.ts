import type { Reroute } from '@sveltejs/kit/hooks';

const ROOT_SLUG = 'workspace';
const RESERVED_ROOT_SEGMENTS = new Set(['_app', 'favicon.ico', 'login', 'register', 'robots.txt']);

export const reroute: Reroute = ({ url }) => {
	const firstSegment = url.pathname.split('/').filter(Boolean)[0];

	if (!firstSegment || firstSegment === ROOT_SLUG || RESERVED_ROOT_SEGMENTS.has(firstSegment)) {
		return;
	}

	const pathWithoutPortalSlug = url.pathname.slice(firstSegment.length + 1);
	return `/${pathWithoutPortalSlug}`.replace(/^\/\/+/, '/') || '/';
};
