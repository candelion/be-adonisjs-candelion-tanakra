import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    async up() {
        this.schema.alterTable('lessons', (table) => {
            table
                .enu('video_source', ['cloudflare_stream', 'youtube'], {
                useNative: true,
                enumName: 'lesson_video_source_enum',
            })
                .nullable();
            table
                .enu('video_format', ['standard', 'reel'], {
                useNative: true,
                enumName: 'lesson_video_format_enum',
            })
                .notNullable()
                .defaultTo('standard');
            table.string('youtube_url', 512).nullable();
            table.string('youtube_video_id', 32).nullable();
            table.string('video_aspect_ratio', 16).nullable();
            table.integer('video_width').nullable();
            table.integer('video_height').nullable();
            table.index(['company_id', 'video_format'], 'idx_lessons_company_video_format');
        });
        this.schema.raw(`
      ALTER TABLE lessons
        ADD CONSTRAINT chk_lessons_reel_max_duration
        CHECK (
          video_format <> 'reel'
          OR video_source = 'youtube'
          OR video_duration_seconds <= 120
        ),
        ADD CONSTRAINT chk_lessons_video_dimensions_positive
        CHECK (
          (video_width IS NULL OR video_width > 0)
          AND (video_height IS NULL OR video_height > 0)
        )
    `);
        this.schema.alterTable('companies', (table) => {
            table.integer('uploaded_videos_count').notNullable().defaultTo(0);
            table.integer('uploaded_reels_count').notNullable().defaultTo(0);
            table.integer('uploaded_files_count').notNullable().defaultTo(0);
        });
        this.schema.raw(`
      ALTER TABLE companies
        ADD CONSTRAINT chk_companies_non_negative_media_counts
        CHECK (
          uploaded_videos_count >= 0
          AND uploaded_reels_count >= 0
          AND uploaded_files_count >= 0
        )
    `);
        this.schema.alterTable('media_usage_logs', (table) => {
            table.integer('video_count_delta').notNullable().defaultTo(0);
            table.integer('file_count_delta').notNullable().defaultTo(0);
        });
        this.schema.raw(`
      UPDATE lessons
      SET video_source = 'cloudflare_stream',
          video_aspect_ratio = COALESCE(video_aspect_ratio, '16:9')
      WHERE stream_video_uid IS NOT NULL
        AND video_source IS NULL;

      UPDATE companies c
      SET
        uploaded_videos_count = COALESCE((
          SELECT COUNT(*)::int
          FROM lessons l
          WHERE l.company_id = c.id
            AND l.stream_video_uid IS NOT NULL
            AND l.video_quota_deducted = true
        ), 0),
        uploaded_reels_count = COALESCE((
          SELECT COUNT(*)::int
          FROM lessons l
          WHERE l.company_id = c.id
            AND l.stream_video_uid IS NOT NULL
            AND l.video_quota_deducted = true
            AND l.video_format = 'reel'
        ), 0),
        uploaded_files_count = COALESCE((
          SELECT COUNT(*)::int
          FROM lessons l
          WHERE l.company_id = c.id
            AND l.r2_pdf_key IS NOT NULL
        ), 0) + COALESCE((
          SELECT COUNT(*)::int
          FROM courses cr
          WHERE cr.company_id = c.id
            AND cr.thumbnail_r2_key IS NOT NULL
        ), 0) + COALESCE((
          SELECT COUNT(*)::int
          FROM certificates cert
          WHERE cert.company_id = c.id
            AND cert.r2_pdf_key IS NOT NULL
        ), 0);
    `);
    }
    async down() {
        this.schema.raw('ALTER TABLE lessons DROP CONSTRAINT IF EXISTS chk_lessons_reel_max_duration, DROP CONSTRAINT IF EXISTS chk_lessons_video_dimensions_positive');
        this.schema.raw('ALTER TABLE companies DROP CONSTRAINT IF EXISTS chk_companies_non_negative_media_counts');
        this.schema.alterTable('media_usage_logs', (table) => {
            table.dropColumn('video_count_delta');
            table.dropColumn('file_count_delta');
        });
        this.schema.alterTable('companies', (table) => {
            table.dropColumn('uploaded_videos_count');
            table.dropColumn('uploaded_reels_count');
            table.dropColumn('uploaded_files_count');
        });
        this.schema.alterTable('lessons', (table) => {
            table.dropIndex(['company_id', 'video_format'], 'idx_lessons_company_video_format');
            table.dropColumn('video_source');
            table.dropColumn('video_format');
            table.dropColumn('youtube_url');
            table.dropColumn('youtube_video_id');
            table.dropColumn('video_aspect_ratio');
            table.dropColumn('video_width');
            table.dropColumn('video_height');
        });
        this.schema.raw('DROP TYPE IF EXISTS lesson_video_format_enum');
        this.schema.raw('DROP TYPE IF EXISTS lesson_video_source_enum');
    }
}
//# sourceMappingURL=1760000016000_add_video_reels_youtube_and_file_counts.js.map