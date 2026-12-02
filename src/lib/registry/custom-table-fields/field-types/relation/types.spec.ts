import { describe, expect, it } from 'vitest';
import { toggleRelationRecordId } from './types';

describe('toggleRelationRecordId', () => {
	it('adds and removes record IDs', () => {
		expect(toggleRelationRecordId([12], 24, false)).toEqual([12, 24]);
		expect(toggleRelationRecordId([12, 24], 24, false)).toEqual([12]);
	});

	it('does not remove the last ID from a required relation', () => {
		expect(toggleRelationRecordId([12], 12, true)).toBeNull();
	});
});
