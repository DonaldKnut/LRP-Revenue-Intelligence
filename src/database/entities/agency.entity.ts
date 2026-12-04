import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('agencies')
export class Agency {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'nvarchar', length: 200, unique: true })
  code!: string;

  @Column({ type: 'nvarchar', length: 300 })
  name!: string;

  @Column({ type: 'bit', default: true })
  isActive!: boolean;

  @OneToMany(() => User, (user) => user.agency)
  users!: User[];

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime2' })
  updatedAt!: Date;
}