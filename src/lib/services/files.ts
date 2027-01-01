import { api } from '$lib/api';

export interface UploadedFile {
	uuid: string;
	filename: string;
	mime_type: string;
	size_bytes: number;
	metadata: Record<string, unknown>;
	created_at: string;
}

export async function uploadFile(file: File, onProgress?: (progress: number) => void) {
	const formData = new FormData();
	formData.append('file', file);

	const response = await api.post<UploadedFile>('/files', formData, {
		headers: { 'Content-Type': undefined },
		onUploadProgress: (event) => {
			if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
		}
	});

	return response.data;
}

export async function deleteFile(uuid: string) {
	await api.delete(`/files/${uuid}`);
}

export function getFileDownloadUrl(uuid: string) {
	return `/files/${uuid}/download`;
}
