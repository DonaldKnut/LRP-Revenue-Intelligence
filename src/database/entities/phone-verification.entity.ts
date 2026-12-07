import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Db } from '../column-types'

@Entity('phone_verifications')
export class PhoneVerification {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index()
  @Column({ type: 'uuid' })
  userId!: string

  @Column(Db.str(20))
  phoneE164!: string

  /** SHA-256 hash of OTP. Never store plaintext. */
  @Column(Db.str(128))
  codeHash!: string

  @Column(Db.datetime())
  expiresAt!: Date

  @Column({ type: 'int', default: 0 })
  attemptCount!: number

  @Column({ type: 'int', default: 5 })
  maxAttempts!: number

  @Column({ ...Db.datetime(), nullable: true })
  lastSentAt!: Date | null

  @Column({ type: 'int', default: 0 })
  sendCount!: number

  @Column(Db.bool(false))
  consumed!: boolean

  @Column({ ...Db.str(40), default: 'registration' })
  purpose!: string

  @CreateDateColumn(Db.datetime())
  createdAt!: Date
}
