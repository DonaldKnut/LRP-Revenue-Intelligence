import { DATE_COLUMN_TYPE } from '../column-types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('whatsapp_webhook_events')
export class WhatsAppWebhookEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 200 })
  idempotencyKey!: string;

  @Column({ type: 'varchar', length: 40 })
  eventType!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  fromPhoneE164!: string | null;

  @Column({ type: 'varchar', length: 40, default: 'received' })
  status!: string;

  @Column({ type: 'text', nullable: true })
  payloadSummaryJson!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: DATE_COLUMN_TYPE, nullable: true })
  processedAt!: Date | null;
}