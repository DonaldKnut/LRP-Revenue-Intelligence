import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DataSourceKind } from '../../common/enums';

@Entity('data_freshness')
export class DataFreshness {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'nvarchar', length: 80 })
  datasetKey!: string;

  @Column({ type: 'nvarchar', length: 40 })
  sourceKind!: DataSourceKind;

  @Column({ type: 'nvarchar', length: 200 })
  sourceLabel!: string;

  @Column({ type: 'datetime2' })
  asOf!: Date;

  @Column({ type: 'nvarchar', length: 500, nullable: true })
  notes!: string | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime2' })
  updatedAt!: Date;
}