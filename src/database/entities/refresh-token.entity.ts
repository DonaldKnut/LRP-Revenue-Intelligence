import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  userId!: string;

  /** SHA-256 of the opaque refresh token. */
  @Index({ unique: true })
  @Column({ type: 'nvarchar', length: 128 })
  tokenHash!: string;

  @Column({ type: 'datetime2' })
  expiresAt!: Date;

  @Column({ type: 'datetime2', nullable: true })
  revokedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  replacedByTokenId!: string | null;

  @Column({ type: 'nvarchar', length: 255, nullable: true })
  userAgent!: string | null;

  @Column({ type: 'nvarchar', length: 64, nullable: true })
  ipAddress!: string | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;
}