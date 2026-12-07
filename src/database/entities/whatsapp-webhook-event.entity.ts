import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Db } from '../column-types'

@Entity('whatsapp_webhook_events')
export class WhatsAppWebhookEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column(Db.str(200))
  idempotencyKey!: string

  @Column(Db.str(40))
  eventType!: string

  @Column({ ...Db.str(20), nullable: true })
  fromPhoneE164!: string | null

  @Column({ ...Db.str(40), default: 'received' })
  status!: string

  @Column({ ...Db.text(), nullable: true })
  payloadSummaryJson!: string | null

  @CreateDateColumn(Db.datetime())
  createdAt!: Date

  @Column({ ...Db.datetime(), nullable: true })
  processedAt!: Date | null
}
