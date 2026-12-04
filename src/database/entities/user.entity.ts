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
  @Column({ type: 'nvarchar', length: 20 })
  phoneE164!: string;

  @Column({ type: 'nvarchar', length: 120 })
  firstName!: string;

  @Column({ type: 'nvarchar', length: 120 })
  lastName!: string;

  @Column({ type: 'nvarchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'nvarchar', length: 255 })
  passwordHash!: string;

  @Column({ type: 'nvarchar', length: 40 })
  role!: UserRole;

  @Column({ type: 'nvarchar', length: 40 })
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

  @Column({ type: 'nvarchar', length: 20, nullable: true })
  whatsappPhoneE164!: string | null;

  @Column({ type: 'datetime2', nullable: true })
  whatsappLinkedAt!: Date | null;

  @Column({ type: 'datetime2', nullable: true })
  phoneVerifiedAt!: Date | null;

  @Column({ type: 'datetime2', nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime2' })
  updatedAt!: Date;
}