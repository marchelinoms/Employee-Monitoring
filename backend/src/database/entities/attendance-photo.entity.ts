import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Attendance } from './attendance.entity';

export enum PhotoScanStatus {
  PENDING = 'pending',
  CLEAN = 'clean',
  FLAGGED = 'flagged',
}

@Entity('attendance_photos')
export class AttendancePhoto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255 })
  originalFilename!: string;

  @Column({ length: 255 })
  storagePath!: string;

  @Column({ length: 100 })
  mimeType!: string;

  @Column({ type: 'int' })
  fileSize!: number;

  @Column({
    type: 'simple-enum',
    enum: PhotoScanStatus,
    default: PhotoScanStatus.PENDING,
  })
  scanStatus!: PhotoScanStatus;

  @CreateDateColumn()
  uploadedAt!: Date;

  // Relations
  @Column()
  attendanceId!: string;

  @ManyToOne(() => Attendance, (attendance) => attendance.photos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'attendanceId' })
  attendance!: Attendance;
}
