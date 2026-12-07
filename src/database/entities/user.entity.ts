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
} from 'typeorm'
import { UserRole, UserStatus } from '../../common/enums'
import { Db } from '../column-types'
import { Agency } from './agency.entity'
import { PayeProfile } from './paye-profile.entity'
import { UserGeoPermission } from './user-geo-permission.entity'

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column(Db.str(20))
  phoneE164!: string

  @Column(Db.str(120))
  firstName!: string

  @Column(Db.str(120))
  lastName!: string

  @Column({ ...Db.str(255), nullable: true })
  email!: string | null

  @Column(Db.str(255))
  passwordHash!: string

  @Column(Db.str(40))
  role!: UserRole

  @Column(Db.str(40))
  status!: UserStatus

  @Column({ type: 'uuid' })
  agencyId!: string

  @ManyToOne(() => Agency, (agency) => agency.users, { eager: false })
  @JoinColumn({ name: 'agencyId' })
  agency!: Agency

  @OneToOne(() => PayeProfile, (profile) => profile.user, { nullable: true })
  payeProfile!: PayeProfile | null

  @OneToMany(() => UserGeoPermission, (perm) => perm.user)
  geoPermissions!: UserGeoPermission[]

  @Column({ ...Db.str(20), nullable: true })
  whatsappPhoneE164!: string | null

  @Column({ ...Db.datetime(), nullable: true })
  whatsappLinkedAt!: Date | null

  @Column({ ...Db.datetime(), nullable: true })
  phoneVerifiedAt!: Date | null

  @Column({ ...Db.datetime(), nullable: true })
  lastLoginAt!: Date | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @UpdateDateColumn(Db.datetime())
  updatedAt!: Date
}
