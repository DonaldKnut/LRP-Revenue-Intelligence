import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { Db } from '../column-types'
import { GeographicUnit } from './geographic-unit.entity'
import { User } from './user.entity'

@Entity('user_geo_permissions')
@Unique(['userId', 'geographicUnitId'])
export class UserGeoPermission {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index()
  @Column({ type: 'uuid' })
  userId!: string

  @ManyToOne(() => User, (user) => user.geoPermissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User

  @Column({ type: 'uuid' })
  geographicUnitId!: string

  @ManyToOne(() => GeographicUnit, { eager: true })
  @JoinColumn({ name: 'geographicUnitId' })
  geographicUnit!: GeographicUnit

  /** When true, permission includes all descendants. */
  @Column(Db.bool(true))
  includeDescendants!: boolean

  @CreateDateColumn(Db.datetime())
  createdAt!: Date
}
