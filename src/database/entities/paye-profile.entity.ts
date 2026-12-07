import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Db } from '../column-types'
import { User } from './user.entity'

/**
 * System-issued PAYE profile identifier.
 * This is NOT claimed to be an official tax identifier.
 * When LRP provides an authorized issuer, integrate via PayeIssuerPort.
 */
@Entity('paye_profiles')
export class PayeProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column(Db.str(64))
  profileId!: string

  @Column({ type: 'uuid', unique: true })
  userId!: string

  @OneToOne(() => User, (user) => user.payeProfile)
  @JoinColumn({ name: 'userId' })
  user!: User

  @Column({ ...Db.str(40), default: 'internal' })
  issuerMode!: string

  @Column({ ...Db.str(100), nullable: true })
  externalIssuerRef!: string | null

  @Column(Db.bool(true))
  immutable!: boolean

  @CreateDateColumn(Db.datetime())
  issuedAt!: Date
}
