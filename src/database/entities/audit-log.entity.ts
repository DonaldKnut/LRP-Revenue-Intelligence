import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuditAction } from '../../common/enums';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null;

  @Index()
  @Column({ type: 'nvarchar', length: 80 })
  action!: AuditAction | string;

  @Column({ type: 'nvarchar', length: 80, nullable: true })
  resourceType!: string | null;

  @Column({ type: 'nvarchar', length: 120, nullable: true })
  resourceId!: string | null;

  @Column({ type: 'nvarchar', length: 64, nullable: true })
  ipAddress!: string | null;

  @Column({ type: 'nvarchar', length: 255, nullable: true })
  userAgent!: string | null;

  /** Redacted metadata only — no secrets, OTPs, or tokens. */
  @Column({ type: 'nvarchar', length: 'max', nullable: true })
  metadataJson!: string | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;
}