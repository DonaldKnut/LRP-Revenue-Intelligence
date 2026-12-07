import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { Db } from '../column-types'
import { User } from './user.entity'

@Entity('agencies')
export class Agency {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ ...Db.str(200), unique: true })
  code!: string

  @Column(Db.str(300))
  name!: string

  @Column(Db.bool(true))
  isActive!: boolean

  @OneToMany(() => User, (user) => user.agency)
  users!: User[]

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @UpdateDateColumn(Db.datetime())
  updatedAt!: Date
}
