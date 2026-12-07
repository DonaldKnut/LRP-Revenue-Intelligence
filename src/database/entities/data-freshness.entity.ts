import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { DataSourceKind } from '../../common/enums'
import { Db } from '../column-types'

@Entity('data_freshness')
export class DataFreshness {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column(Db.str(80))
  datasetKey!: string

  @Column(Db.str(40))
  sourceKind!: DataSourceKind

  @Column(Db.str(200))
  sourceLabel!: string

  @Column(Db.datetime())
  asOf!: Date

  @Column({ ...Db.str(500), nullable: true })
  notes!: string | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @UpdateDateColumn(Db.datetime())
  updatedAt!: Date
}
