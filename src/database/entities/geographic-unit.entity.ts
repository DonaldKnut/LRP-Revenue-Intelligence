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
  @Column({ type: 'varchar', length: 64 })
  code!: string;

  @Column({ type: 'varchar', length: 300 })
  name!: string;

  @Column({ type: 'varchar', length: 20 })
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

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}