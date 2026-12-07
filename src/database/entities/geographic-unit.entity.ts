import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { GeographicLevel } from '../../common/enums'
import { Db } from '../column-types'

@Entity('geographic_units')
export class GeographicUnit {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column(Db.str(64))
  code!: string

  @Column(Db.str(300))
  name!: string

  @Column(Db.str(20))
  level!: GeographicLevel

  @Column({ type: 'uuid', nullable: true })
  parentId!: string | null

  @ManyToOne(() => GeographicUnit, (unit) => unit.children, {
    nullable: true,
  })
  @JoinColumn({ name: 'parentId' })
  parent!: GeographicUnit | null

  @OneToMany(() => GeographicUnit, (unit) => unit.parent)
  children!: GeographicUnit[]

  @Column(Db.bool(true))
  isActive!: boolean

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @UpdateDateColumn(Db.datetime())
  updatedAt!: Date
}
