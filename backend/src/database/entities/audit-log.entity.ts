import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  LOGIN_FAILED = 'login_failed',
}

@Entity('audit_logs')
@Index(['entityType', 'entityId'])
@Index(['actorId'])
@Index(['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 50 })
  entityType!: string;

  @Column({ length: 36, nullable: true })
  entityId?: string;

  @Column({
    type: 'simple-enum',
    enum: AuditAction,
  })
  action!: AuditAction;

  @Column({ type: 'simple-json', nullable: true })
  oldValues?: Record<string, unknown>;

  @Column({ type: 'simple-json', nullable: true })
  newValues?: Record<string, unknown>;

  @Column({ length: 36, nullable: true })
  actorId?: string;

  @Column({ length: 45, nullable: true })
  ipAddress?: string;

  @Column({ length: 255, nullable: true })
  userAgent?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
