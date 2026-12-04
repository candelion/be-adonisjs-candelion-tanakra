import { test } from '@japa/runner';
import ProgressService from '#services/progress_service';
import XenditService from '#services/xendit_service';
test.group('ProgressService anti-cheat segment merging', () => {
    test('merges adjacent and overlapping watched segments without double-counting', ({ assert }) => {
        const service = new ProgressService();
        const step1 = service.mergeWatchedSegments([], 0, 15, 100);
        assert.deepEqual(step1.merged, [[0, 15]]);
        assert.equal(step1.uniqueSeconds, 15);
        const step2 = service.mergeWatchedSegments(step1.merged, 10, 25, 100);
        assert.deepEqual(step2.merged, [[0, 25]]);
        assert.equal(step2.uniqueSeconds, 25);
        const step3 = service.mergeWatchedSegments(step2.merged, 60, 80, 100);
        assert.deepEqual(step3.merged, [
            [0, 25],
            [60, 80],
        ]);
        assert.equal(step3.uniqueSeconds, 45);
    });
    test('ignores anti-cheat seeking jumps larger than 30 seconds in a single heartbeat', ({ assert, }) => {
        const service = new ProgressService();
        const result = service.mergeWatchedSegments([[0, 10]], 10, 95, 100);
        assert.deepEqual(result.merged, [[0, 10]]);
        assert.equal(result.uniqueSeconds, 10);
    });
    test('clamps watched segments to maxVideoDuration', ({ assert }) => {
        const service = new ProgressService();
        const result = service.mergeWatchedSegments([], 85, 115, 100);
        assert.deepEqual(result.merged, [[85, 100]]);
        assert.equal(result.uniqueSeconds, 15);
    });
});
test.group('XenditService constant-time webhook callback token verification', () => {
    test('accepts matching callback token and rejects mismatches or missing secrets', ({ assert, }) => {
        const xendit = new XenditService();
        assert.isTrue(xendit.verifyCallbackToken('xnd_secret_token_123', 'xnd_secret_token_123'));
        assert.isFalse(xendit.verifyCallbackToken('xnd_secret_token_124', 'xnd_secret_token_123'));
        assert.isFalse(xendit.verifyCallbackToken('short', 'xnd_secret_token_123'));
        assert.isFalse(xendit.verifyCallbackToken(undefined, 'xnd_secret_token_123'));
        assert.isFalse(xendit.verifyCallbackToken('any_token', ''));
    });
});
//# sourceMappingURL=progress_and_webhooks.spec.js.map