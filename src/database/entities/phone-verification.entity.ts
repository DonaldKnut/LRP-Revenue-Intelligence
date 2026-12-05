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

  @Column({ type: 'nvarchar', length: 20 })
  phoneE164!: string;

  /** SHA-256 hash of OTP. Never store plaintext. */
  @Column({ type: 'nvarchar', length: 128 })
  codeHash!: string;

  @Column({ type: 'datetime2' })
  expiresAt!: Date;

  @Column({ type: 'int', default: 0 })
  attemptCount!: number;

  @Column({ type: 'int', default: 5 })
  maxAttempts!: number;

  @Column({ type: 'datetime2', nullable: true })
  lastSentAt!: Date | null;

  @Column({ type: 'int', default: 0 })
  sendCount!: number;

  @Column({ type: 'bit', default: false })
  consumed!: boolean;

  @Column({ type: 'nvarchar', length: 40, default: 'registration' })
  purpose!: string;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;
}