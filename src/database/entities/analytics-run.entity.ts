import { DATE_COLUMN_TYPE } from '../column-types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('analytics_runs')
export class AnalyticsRun {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'varchar', length: 40 })
  kind!: 'forecast' | 'anomaly' | 'import';

  @Column({ type: 'varchar', length: 80 })
  modelName!: string;

  @Column({ type: 'varchar', length: 40 })
  modelVersion!: string;

  @Column({ type: 'varchar', length: 40 })
  status!: string;

  @Column({ type: 'text', nullable: true })
  parametersJson!: string | null;

  @Column({ type: 'text', nullable: true })
  resultSummaryJson!: string | null;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  periodStart!: Date | null;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  periodEnd!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  completedAt!: Date | null;
}