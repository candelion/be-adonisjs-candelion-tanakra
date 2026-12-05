import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Tabel Phase 5: penilaian, negosiasi, pembayaran, permasalahan, dan instruksi.
 * Semua modul terhubung ke bidang/proyek agar dapat diringkas di dasbor pimpinan.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE valuation_status_enum AS ENUM ('draft', 'submitted', 'approved', 'rejected');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE valuation_method_enum AS ENUM ('market_comparison', 'income', 'cost', 'other');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE negotiation_status_enum AS ENUM ('preparing', 'in_progress', 'agreed', 'failed', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE payment_status_enum AS ENUM ('planned', 'approved', 'paid', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE issue_category_enum AS ENUM ('boundary', 'ownership', 'legal', 'social', 'environment', 'other');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE issue_severity_enum AS ENUM ('low', 'medium', 'high', 'critical');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE issue_status_enum AS ENUM ('open', 'in_progress', 'resolved', 'closed');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE instruction_priority_enum AS ENUM ('normal', 'high', 'urgent');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE instruction_status_enum AS ENUM ('open', 'acknowledged', 'completed');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)

    this.schema.raw(`
      CREATE TABLE land_valuations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        land_id uuid NOT NULL REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        status valuation_status_enum NOT NULL DEFAULT 'draft',
        method valuation_method_enum NOT NULL DEFAULT 'market_comparison',
        market_value numeric(18, 2) NOT NULL CHECK (market_value >= 0),
        offer_value numeric(18, 2) NOT NULL CHECK (offer_value >= 0),
        approved_value numeric(18, 2) NULL CHECK (approved_value IS NULL OR approved_value >= 0),
        valuation_date date NULL,
        valuer_name varchar(180) NULL,
        notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        approved_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        approved_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );

      CREATE TABLE land_negotiations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        land_id uuid NOT NULL REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        status negotiation_status_enum NOT NULL DEFAULT 'preparing',
        round integer NOT NULL DEFAULT 1 CHECK (round > 0),
        offer_amount numeric(18, 2) NOT NULL CHECK (offer_amount >= 0),
        counter_amount numeric(18, 2) NULL CHECK (counter_amount IS NULL OR counter_amount >= 0),
        agreed_amount numeric(18, 2) NULL CHECK (agreed_amount IS NULL OR agreed_amount >= 0),
        scheduled_at date NULL,
        closed_at date NULL,
        negotiator_id uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );

      CREATE TABLE land_payments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        land_id uuid NOT NULL REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        status payment_status_enum NOT NULL DEFAULT 'planned',
        term varchar(80) NOT NULL,
        amount numeric(18, 2) NOT NULL CHECK (amount >= 0),
        due_date date NULL,
        paid_at timestamptz NULL,
        payment_method varchar(80) NULL,
        reference_number varchar(120) NULL,
        notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        approved_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        approved_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );

      CREATE TABLE land_issues (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        land_id uuid NULL REFERENCES lands (id) ON DELETE SET NULL,
        category issue_category_enum NOT NULL DEFAULT 'other',
        severity issue_severity_enum NOT NULL DEFAULT 'medium',
        status issue_status_enum NOT NULL DEFAULT 'open',
        title varchar(180) NOT NULL,
        description text NULL,
        resolution text NULL,
        assigned_to uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        reported_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        resolved_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );

      CREATE TABLE instructions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NULL REFERENCES projects (id) ON DELETE SET NULL,
        recipient_role user_role_enum NOT NULL,
        priority instruction_priority_enum NOT NULL DEFAULT 'normal',
        status instruction_status_enum NOT NULL DEFAULT 'open',
        title varchar(180) NOT NULL,
        body text NULL,
        due_date date NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        acknowledged_at timestamptz NULL,
        completed_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );
    `)

    this.schema.raw(
      'CREATE INDEX idx_land_valuations_land_active ON land_valuations (land_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_valuations_project_active ON land_valuations (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_negotiations_land_active ON land_negotiations (land_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_negotiations_project_active ON land_negotiations (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_payments_project_active ON land_payments (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_payments_land_active ON land_payments (land_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_issues_project_active ON land_issues (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_issues_status_active ON land_issues (status, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_instructions_recipient_active ON instructions (recipient_role, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_instructions_project_active ON instructions (project_id, deleted_at)'
    )
  }

  async down() {
    this.schema.raw('DROP TABLE IF EXISTS instructions')
    this.schema.raw('DROP TABLE IF EXISTS land_issues')
    this.schema.raw('DROP TABLE IF EXISTS land_payments')
    this.schema.raw('DROP TABLE IF EXISTS land_negotiations')
    this.schema.raw('DROP TABLE IF EXISTS land_valuations')
    for (const type of [
      'instruction_status_enum',
      'instruction_priority_enum',
      'issue_status_enum',
      'issue_severity_enum',
      'issue_category_enum',
      'payment_status_enum',
      'negotiation_status_enum',
      'valuation_method_enum',
      'valuation_status_enum',
    ]) {
      this.schema.raw(`DROP TYPE IF EXISTS ${type}`)
    }
  }
}
