import { DATE_COLUMN_TYPE } from '../column-types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole, UserStatus } from '../../common/enums';
import { Agency } from './agency.entity';
import { PayeProfile } from './paye-profile.entity';
import { UserGeoPermission } from './user-geo-permission.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 20 })
  phoneE164!: string;

  @Column({ type: 'varchar', length: 120 })
  firstName!: string;

  @Column({ type: 'varchar', length: 120 })
  lastName!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 40 })
  role!: UserRole;

  @Column({ type: 'varchar', length: 40 })
  status!: UserStatus;

  @Column({ type: 'uuid' })
  agencyId!: string;

  @ManyToOne(() => Agency, (agency) => agency.users, { eager: false })
  @JoinColumn({ name: 'agencyId' })
  agency!: Agency;

  @OneToOne(() => PayeProfile, (profile) => profile.user, { nullable: true })
  payeProfile!: PayeProfile | null;

  @OneToMany(() => UserGeoPermission, (perm) => perm.user)
  geoPermissions!: UserGeoPermission[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  whatsappPhoneE164!: string | null;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  whatsappLinkedAt!: Date | null;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  phoneVerifiedAt!: Date | null;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}