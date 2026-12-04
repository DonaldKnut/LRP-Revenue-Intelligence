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
} from 'typeorm';
import { GeographicLevel } from '../../common/enums';

@Entity('geographic_units')
export class GeographicUnit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'nvarchar', length: 64 })
  code!: string;

  @Column({ type: 'nvarchar', length: 300 })
  name!: string;

  @Column({ type: 'nvarchar', length: 20 })
  level!: GeographicLevel;

  @Column({ type: 'uuid', nullable: true })
  parentId!: string | null;

  @ManyToOne(() => GeographicUnit, (unit) => unit.children, {
    nullable: true,
  })
  @JoinColumn({ name: 'parentId' })
  parent!: GeographicUnit | null;

  @OneToMany(() => GeographicUnit, (unit) => unit.parent)
  children!: GeographicUnit[];

  @Column({ type: 'bit', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime2' })
  updatedAt!: Date;
}