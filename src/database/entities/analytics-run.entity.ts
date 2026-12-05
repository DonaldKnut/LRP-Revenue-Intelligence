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
  @Column({ type: 'nvarchar', length: 40 })
  kind!: 'forecast' | 'anomaly' | 'import';

  @Column({ type: 'nvarchar', length: 80 })
  modelName!: string;

  @Column({ type: 'nvarchar', length: 40 })
  modelVersion!: string;

  @Column({ type: 'nvarchar', length: 40 })
  status!: string;

  @Column({ type: 'nvarchar', length: 'max', nullable: true })
  parametersJson!: string | null;

  @Column({ type: 'nvarchar', length: 'max', nullable: true })
  resultSummaryJson!: string | null;

  @Column({ type: 'datetime2', nullable: true })
  periodStart!: Date | null;

  @Column({ type: 'datetime2', nullable: true })
  periodEnd!: Date | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @Column({ type: 'datetime2', nullable: true })
  completedAt!: Date | null;
}