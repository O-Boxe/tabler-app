import { describe, expect, it } from 'vitest';
import { toggleRoleRecordId } from './types';

describe('toggleRoleRecordId', () => {
	it('adds and removes record IDs', () => {
		expect(toggleRoleRecordId([12], 24, false)).toEqual([12, 24]);
		expect(toggleRoleRecordId([12, 24], 24, false)).toEqual([12]);
	});

	it('does not remove the last ID from a required role', () => {
		expect(toggleRoleRecordId([12], 12, true)).toBeNull();
	});
});
