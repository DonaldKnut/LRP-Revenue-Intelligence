import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { AuditAction } from '../../common/enums'
import { Db } from '../column-types'

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index()
  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null

  @Index()
  @Column(Db.str(80))
  action!: AuditAction | string

  @Column({ ...Db.str(80), nullable: true })
  resourceType!: string | null

  @Column({ ...Db.str(120), nullable: true })
  resourceId!: string | null

  @Column({ ...Db.str(64), nullable: true })
  ipAddress!: string | null

  @Column({ ...Db.str(255), nullable: true })
  userAgent!: string | null

  /** Redacted metadata only — no secrets, OTPs, or tokens. */
  @Column({ ...Db.text(), nullable: true })
  metadataJson!: string | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date
}
