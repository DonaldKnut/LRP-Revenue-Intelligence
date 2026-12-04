import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1733310000000 implements MigrationInterface {
  name = 'InitialSchema1733310000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      IF OBJECT_ID('agencies', 'U') IS NULL
      CREATE TABLE agencies (
        id uniqueidentifier NOT NULL CONSTRAINT PK_agencies PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        code nvarchar(200) NOT NULL UNIQUE,
        name nvarchar(300) NOT NULL,
        isActive bit NOT NULL CONSTRAINT DF_agencies_isActive DEFAULT 1,
        createdAt datetime2 NOT NULL CONSTRAINT DF_agencies_createdAt DEFAULT SYSUTCDATETIME(),
        updatedAt datetime2 NOT NULL CONSTRAINT DF_agencies_updatedAt DEFAULT SYSUTCDATETIME()
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('geographic_units', 'U') IS NULL
      CREATE TABLE geographic_units (
        id uniqueidentifier NOT NULL CONSTRAINT PK_geographic_units PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        code nvarchar(64) NOT NULL UNIQUE,
        name nvarchar(300) NOT NULL,
        level nvarchar(20) NOT NULL,
        parentId uniqueidentifier NULL,
        isActive bit NOT NULL CONSTRAINT DF_geo_isActive DEFAULT 1,
        createdAt datetime2 NOT NULL CONSTRAINT DF_geo_createdAt DEFAULT SYSUTCDATETIME(),
        updatedAt datetime2 NOT NULL CONSTRAINT DF_geo_updatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_geo_parent FOREIGN KEY (parentId) REFERENCES geographic_units(id)
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('users', 'U') IS NULL
      CREATE TABLE users (
        id uniqueidentifier NOT NULL CONSTRAINT PK_users PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        phoneE164 nvarchar(20) NOT NULL UNIQUE,
        firstName nvarchar(120) NOT NULL,
        lastName nvarchar(120) NOT NULL,
        email nvarchar(255) NULL,
        passwordHash nvarchar(255) NOT NULL,
        role nvarchar(40) NOT NULL,
        status nvarchar(40) NOT NULL,
        agencyId uniqueidentifier NOT NULL,
        whatsappPhoneE164 nvarchar(20) NULL,
        whatsappLinkedAt datetime2 NULL,
        phoneVerifiedAt datetime2 NULL,
        lastLoginAt datetime2 NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_users_createdAt DEFAULT SYSUTCDATETIME(),
        updatedAt datetime2 NOT NULL CONSTRAINT DF_users_updatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_users_agency FOREIGN KEY (agencyId) REFERENCES agencies(id)
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('paye_profiles', 'U') IS NULL
      CREATE TABLE paye_profiles (
        id uniqueidentifier NOT NULL CONSTRAINT PK_paye_profiles PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        profileId nvarchar(64) NOT NULL UNIQUE,
        userId uniqueidentifier NOT NULL UNIQUE,
        issuerMode nvarchar(40) NOT NULL CONSTRAINT DF_paye_issuer DEFAULT 'internal',
        externalIssuerRef nvarchar(100) NULL,
        immutable bit NOT NULL CONSTRAINT DF_paye_immutable DEFAULT 1,
        issuedAt datetime2 NOT NULL CONSTRAINT DF_paye_issuedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_paye_user FOREIGN KEY (userId) REFERENCES users(id)
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('phone_verifications', 'U') IS NULL
      CREATE TABLE phone_verifications (
        id uniqueidentifier NOT NULL CONSTRAINT PK_phone_verifications PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        userId uniqueidentifier NOT NULL,
        phoneE164 nvarchar(20) NOT NULL,
        codeHash nvarchar(128) NOT NULL,
        expiresAt datetime2 NOT NULL,
        attemptCount int NOT NULL CONSTRAINT DF_pv_attempts DEFAULT 0,
        maxAttempts int NOT NULL CONSTRAINT DF_pv_max DEFAULT 5,
        lastSentAt datetime2 NULL,
        sendCount int NOT NULL CONSTRAINT DF_pv_send DEFAULT 0,
        consumed bit NOT NULL CONSTRAINT DF_pv_consumed DEFAULT 0,
        purpose nvarchar(40) NOT NULL CONSTRAINT DF_pv_purpose DEFAULT 'registration',
        createdAt datetime2 NOT NULL CONSTRAINT DF_pv_createdAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_phone_verifications_userId ON phone_verifications(userId);
    `);

    await queryRunner.query(`
      IF OBJECT_ID('refresh_tokens', 'U') IS NULL
      CREATE TABLE refresh_tokens (
        id uniqueidentifier NOT NULL CONSTRAINT PK_refresh_tokens PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        userId uniqueidentifier NOT NULL,
        tokenHash nvarchar(128) NOT NULL UNIQUE,
        expiresAt datetime2 NOT NULL,
        revokedAt datetime2 NULL,
        replacedByTokenId uniqueidentifier NULL,
        userAgent nvarchar(255) NULL,
        ipAddress nvarchar(64) NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_rt_createdAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_refresh_tokens_userId ON refresh_tokens(userId);
    `);

    await queryRunner.query(`
      IF OBJECT_ID('user_geo_permissions', 'U') IS NULL
      CREATE TABLE user_geo_permissions (
        id uniqueidentifier NOT NULL CONSTRAINT PK_user_geo_permissions PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        userId uniqueidentifier NOT NULL,
        geographicUnitId uniqueidentifier NOT NULL,
        includeDescendants bit NOT NULL CONSTRAINT DF_ugp_desc DEFAULT 1,
        createdAt datetime2 NOT NULL CONSTRAINT DF_ugp_createdAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_user_geo UNIQUE (userId, geographicUnitId),
        CONSTRAINT FK_ugp_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT FK_ugp_geo FOREIGN KEY (geographicUnitId) REFERENCES geographic_units(id)
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('audit_logs', 'U') IS NULL
      CREATE TABLE audit_logs (
        id uniqueidentifier NOT NULL CONSTRAINT PK_audit_logs PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        actorUserId uniqueidentifier NULL,
        action nvarchar(80) NOT NULL,
        resourceType nvarchar(80) NULL,
        resourceId nvarchar(120) NULL,
        ipAddress nvarchar(64) NULL,
        userAgent nvarchar(255) NULL,
        metadataJson nvarchar(max) NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_audit_createdAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_audit_logs_actor ON audit_logs(actorUserId);
      CREATE INDEX IX_audit_logs_action ON audit_logs(action);
    `);

    await queryRunner.query(`
      IF OBJECT_ID('whatsapp_webhook_events', 'U') IS NULL
      CREATE TABLE whatsapp_webhook_events (
        id uniqueidentifier NOT NULL CONSTRAINT PK_whatsapp_webhook_events PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        idempotencyKey nvarchar(200) NOT NULL UNIQUE,
        eventType nvarchar(40) NOT NULL,
        fromPhoneE164 nvarchar(20) NULL,
        status nvarchar(40) NOT NULL CONSTRAINT DF_wa_status DEFAULT 'received',
        payloadSummaryJson nvarchar(max) NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_wa_createdAt DEFAULT SYSUTCDATETIME(),
        processedAt datetime2 NULL
      );
    `);

    await queryRunner.query(`
      IF OBJECT_ID('analytics_runs', 'U') IS NULL
      CREATE TABLE analytics_runs (
        id uniqueidentifier NOT NULL CONSTRAINT PK_analytics_runs PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        kind nvarchar(40) NOT NULL,
        modelName nvarchar(80) NOT NULL,
        modelVersion nvarchar(40) NOT NULL,
        status nvarchar(40) NOT NULL,
        parametersJson nvarchar(max) NULL,
        resultSummaryJson nvarchar(max) NULL,
        periodStart datetime2 NULL,
        periodEnd datetime2 NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_ar_createdAt DEFAULT SYSUTCDATETIME(),
        completedAt datetime2 NULL
      );
      CREATE INDEX IX_analytics_runs_kind ON analytics_runs(kind);
    `);

    await queryRunner.query(`
      IF OBJECT_ID('data_freshness', 'U') IS NULL
      CREATE TABLE data_freshness (
        id uniqueidentifier NOT NULL CONSTRAINT PK_data_freshness PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        datasetKey nvarchar(80) NOT NULL UNIQUE,
        sourceKind nvarchar(40) NOT NULL,
        sourceLabel nvarchar(200) NOT NULL,
        asOf datetime2 NOT NULL,
        notes nvarchar(500) NULL,
        createdAt datetime2 NOT NULL CONSTRAINT DF_df_createdAt DEFAULT SYSUTCDATETIME(),
        updatedAt datetime2 NOT NULL CONSTRAINT DF_df_updatedAt DEFAULT SYSUTCDATETIME()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS data_freshness;`);
    await queryRunner.query(`DROP TABLE IF EXISTS analytics_runs;`);
    await queryRunner.query(`DROP TABLE IF EXISTS whatsapp_webhook_events;`);
    await queryRunner.query(`DROP TABLE IF EXISTS audit_logs;`);
    await queryRunner.query(`DROP TABLE IF EXISTS user_geo_permissions;`);
    await queryRunner.query(`DROP TABLE IF EXISTS refresh_tokens;`);
    await queryRunner.query(`DROP TABLE IF EXISTS phone_verifications;`);
    await queryRunner.query(`DROP TABLE IF EXISTS paye_profiles;`);
    await queryRunner.query(`DROP TABLE IF EXISTS users;`);
    await queryRunner.query(`DROP TABLE IF EXISTS geographic_units;`);
    await queryRunner.query(`DROP TABLE IF EXISTS agencies;`);
  }
}