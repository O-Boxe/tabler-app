import axios from 'axios';
import { goto } from '$app/navigation';
import { browser } from '$app/environment';
import { localizeHref, path } from './path';
import { getPortalContext } from './portal-context';

const API_URL = import.meta.env.VITE_PUBLIC_API_URL || 'http://localhost:3000';

function attachPortalContext(config) {
	if (!config.headers) config.headers = {};

	const portalContext = getPortalContext();
	if (portalContext) {
		config.headers['X-Portal-Context'] = portalContext;
	} else {
		delete config.headers['X-Portal-Context'];
	}

	return config;
}

export const api = axios.create({
	baseURL: API_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json'
	}
});

const refreshApi = axios.create({
	baseURL: API_URL,
	withCredentials: true
});

// Les deux clients doivent transmettre le même contexte, y compris lors du refresh.
api.interceptors.request.use(attachPortalContext);
refreshApi.interceptors.request.use(attachPortalContext);

let refreshPromise = null;
let redirecting = false;

async function redirectToUnlogged() {
	if (!browser || redirecting) return;

	redirecting = true;
	await goto(localizeHref(path.login));
}

// Intercepteur de réponse
api.interceptors.response.use(
	async (response) => {
		if (response.status === 201) {
			await redirectToUnlogged();
		}

		return response;
	},

	async (error) => {
		const originalRequest = error.config;

		if (!originalRequest) {
			return Promise.reject(error);
		}

		// Session expirée
		if (error.response?.status === 401) {
			// Éviter les boucles
			if (originalRequest.url?.includes('/auth/refresh') || originalRequest._retry) {
				await redirectToUnlogged();
				return Promise.reject(error);
			}

			originalRequest._retry = true;

			try {
				if (!refreshPromise) {
					refreshPromise = refreshApi.post('/auth/refresh').finally(() => {
						refreshPromise = null;
					});
				}

				await refreshPromise;

				// Rejouer la requête avec les nouveaux cookies et le contexte courant.
				return api(originalRequest);
			} catch (refreshError) {
				await redirectToUnlogged();
				return Promise.reject(refreshError);
			}
		}

		return Promise.reject(error);
	}
);

// Helpers
export const get = (url, config = {}) => api.get(url, config).then((res) => res.data);

export const post = (url, data, config = {}) => api.post(url, data, config).then((res) => res.data);

export const put = (url, data, config = {}) => api.put(url, data, config).then((res) => res.data);

export const patch = (url, data, config = {}) =>
	api.patch(url, data, config).then((res) => res.data);

export const del = (url, config = {}) => api.delete(url, config).then((res) => res.data);

export const logout = () => {
	api.post('/auth/logout', {});

	redirectToUnlogged();
};
