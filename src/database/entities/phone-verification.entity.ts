import { DATE_COLUMN_TYPE } from '../column-types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('phone_verifications')
export class PhoneVerification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 20 })
  phoneE164!: string;

  /** SHA-256 hash of OTP. Never store plaintext. */
  @Column({ type: 'varchar', length: 128 })
  codeHash!: string;

  @Column()
  expiresAt!: Date;

  @Column({ default: 0 })
  attemptCount!: number;

  @Column({ default: 5 })
  maxAttempts!: number;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  lastSentAt!: Date | null;

  @Column({ default: 0 })
  sendCount!: number;

  @Column({ default: false })
  consumed!: boolean;

  @Column({ type: 'varchar', length: 40, default: 'registration' })
  purpose!: string;

  @CreateDateColumn()
  createdAt!: Date;
}