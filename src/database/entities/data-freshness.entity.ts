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
  @Column({ type: 'varchar', length: 80 })
  datasetKey!: string;

  @Column({ type: 'varchar', length: 40 })
  sourceKind!: DataSourceKind;

  @Column({ type: 'varchar', length: 200 })
  sourceLabel!: string;

  @Column()
  asOf!: Date;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}