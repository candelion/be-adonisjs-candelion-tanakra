import { test } from '@japa/runner';
import { parseYoutubeUrl } from '#services/youtube_service';
import CloudflareStreamService from '#services/cloudflare_stream_service';
import { QUOTA_UNIT_PRICE_IDR, REEL_MAX_DURATION_SECONDS, STORAGE_GB_PER_5M_IDR, VIDEO_MINUTES_PER_5M_IDR, } from '../../app/types/vexora.js';
test.group('YouTube URL parser & Short Reels detection', () => {
    test('parses standard youtube.com/watch URL into sanitized nocookie embed', ({ assert }) => {
        const parsed = parseYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s');
        assert.equal(parsed.videoId, 'dQw4w9WgXcQ');
        assert.equal(parsed.detectedFormat, 'standard');
        assert.equal(parsed.canonicalUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
        assert.equal(parsed.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1');
    });
    test('auto-detects /shorts/ URLs as portrait reel format', ({ assert }) => {
        const parsed = parseYoutubeUrl('https://youtube.com/shorts/aqz-KE-bpKQ?feature=share');
        assert.equal(parsed.videoId, 'aqz-KE-bpKQ');
        assert.equal(parsed.detectedFormat, 'reel');
        assert.equal(parsed.canonicalUrl, 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
    });
    test('parses youtu.be short links cleanly', ({ assert }) => {
        const parsed = parseYoutubeUrl('https://youtu.be/M7lc1UVf-VE');
        assert.equal(parsed.videoId, 'M7lc1UVf-VE');
        assert.equal(parsed.detectedFormat, 'standard');
    });
    test('rejects non-YouTube domains, SSRF targets, and javascript URIs', ({ assert }) => {
        const invalidUrls = [
            'http://127.0.0.1:3333/watch?v=dQw4w9WgXcQ',
            'https://evil.example.com/watch?v=dQw4w9WgXcQ',
            'javascript:alert(1)',
            'https://www.youtube.com/watch?v=short',
            'not-a-url',
        ];
        for (const url of invalidUrls) {
            assert.throws(() => parseYoutubeUrl(url));
        }
    });
});
test.group('Media quota constants & Short Reel ceiling', () => {
    test('enforces Rp 5,000,000 = 1,000 video min + 500 GB storage and 120s reel cap', ({ assert, }) => {
        assert.equal(QUOTA_UNIT_PRICE_IDR, 5_000_000);
        assert.equal(VIDEO_MINUTES_PER_5M_IDR, 1000);
        assert.equal(STORAGE_GB_PER_5M_IDR, 500);
        assert.equal(REEL_MAX_DURATION_SECONDS, 120);
    });
    test('allows portrait reels up to 120s and rejects 121s while permitting long standard videos', ({ assert, }) => {
        const stream = new CloudflareStreamService();
        assert.doesNotThrow(() => stream.assertReelDurationLimit('reel', 120));
        assert.throws(() => stream.assertReelDurationLimit('reel', 121));
        assert.doesNotThrow(() => stream.assertReelDurationLimit('standard', 3600));
    });
    test('rejects uploads exceeding remaining company video seconds with 402', ({ assert }) => {
        const stream = new CloudflareStreamService();
        const mockCompany = {
            usedVideoSeconds: 59_900,
            maxVideoSeconds: 60_000,
        };
        assert.doesNotThrow(() => stream.assertVideoQuotaAvailable(mockCompany, 100));
        assert.throws(() => stream.assertVideoQuotaAvailable(mockCompany, 101));
    });
});
//# sourceMappingURL=youtube_and_quota.spec.js.map