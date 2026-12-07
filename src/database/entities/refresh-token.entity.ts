import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Db } from '../column-types'

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index()
  @Column({ type: 'uuid' })
  userId!: string

  /** SHA-256 of the opaque refresh token. */
  @Index({ unique: true })
  @Column(Db.str(128))
  tokenHash!: string

  @Column(Db.datetime())
  expiresAt!: Date

  @Column({ ...Db.datetime(), nullable: true })
  revokedAt!: Date | null

  @Column({ type: 'uuid', nullable: true })
  replacedByTokenId!: string | null

  @Column({ ...Db.str(255), nullable: true })
  userAgent!: string | null

  @Column({ ...Db.str(64), nullable: true })
  ipAddress!: string | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date
}
