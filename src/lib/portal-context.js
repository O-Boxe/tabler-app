const RESERVED_ROOT_SEGMENTS = new Set([
	'',
	'_app',
	'favicon.ico',
	'login',
	'register',
	'robots.txt',
	'workspace'
]);

let activePortalContext = null;

export function setPortalContextFromPath(pathname) {
	const firstSegment = pathname.split('/').filter(Boolean)[0];

	if (!firstSegment || RESERVED_ROOT_SEGMENTS.has(firstSegment)) {
		activePortalContext = null;
		return;
	}

	try {
		activePortalContext = decodeURIComponent(firstSegment);
	} catch {
		activePortalContext = null;
	}
}

export function getPortalContext() {
	return activePortalContext;
}
