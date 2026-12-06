import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';

/**
 * System-issued PAYE profile identifier.
 * This is NOT claimed to be an official tax identifier.
 * When LRP provides an authorized issuer, integrate via PayeIssuerPort.
 */
@Entity('paye_profiles')
export class PayeProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  profileId!: string;

  @Column({ type: 'uuid', unique: true })
  userId!: string;

  @OneToOne(() => User, (user) => user.payeProfile)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'varchar', length: 40, default: 'internal' })
  issuerMode!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  externalIssuerRef!: string | null;

  @Column({ default: true })
  immutable!: boolean;

  @CreateDateColumn()
  issuedAt!: Date;
}