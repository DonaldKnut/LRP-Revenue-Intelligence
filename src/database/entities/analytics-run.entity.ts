import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Db } from '../column-types'

@Entity('analytics_runs')
export class AnalyticsRun {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index()
  @Column(Db.str(40))
  kind!: 'forecast' | 'anomaly' | 'import'

  @Column(Db.str(80))
  modelName!: string

  @Column(Db.str(40))
  modelVersion!: string

  @Column(Db.str(40))
  status!: string

  @Column({ ...Db.text(), nullable: true })
  parametersJson!: string | null

  @Column({ ...Db.text(), nullable: true })
  resultSummaryJson!: string | null

  @Column({ ...Db.datetime(), nullable: true })
  periodStart!: Date | null

  @Column({ ...Db.datetime(), nullable: true })
  periodEnd!: Date | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @Column({ ...Db.datetime(), nullable: true })
  completedAt!: Date | null
}
