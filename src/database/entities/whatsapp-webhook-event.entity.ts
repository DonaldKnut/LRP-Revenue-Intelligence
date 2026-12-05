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
  @Column({ type: 'nvarchar', length: 200 })
  idempotencyKey!: string;

  @Column({ type: 'nvarchar', length: 40 })
  eventType!: string;

  @Column({ type: 'nvarchar', length: 20, nullable: true })
  fromPhoneE164!: string | null;

  @Column({ type: 'nvarchar', length: 40, default: 'received' })
  status!: string;

  @Column({ type: 'nvarchar', length: 'max', nullable: true })
  payloadSummaryJson!: string | null;

  @CreateDateColumn({ type: 'datetime2' })
  createdAt!: Date;

  @Column({ type: 'datetime2', nullable: true })
  processedAt!: Date | null;
}