import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Employee } from './employee.entity';
import { AttendancePhoto } from './attendance-photo.entity';

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LEAVE = 'leave',
  SICK = 'sick',
}

@Entity('attendances')
@Index(['employeeId', 'attendanceDate'], { unique: true })
export class Attendance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'date' })
  attendanceDate!: Date;

  @Column({ type: 'datetime' })
  checkInAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  checkOutAt?: Date;

  @Column({
    type: 'simple-enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.PRESENT,
  })
  status!: AttendanceStatus;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  workLocation?: string;

  @Column({ type: 'datetime' })
  serverReceivedAt!: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Relations
  @Column()
  employeeId!: string;

  @ManyToOne(() => Employee, (employee) => employee.attendances, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'employeeId' })
  employee!: Employee;

  @OneToMany(() => AttendancePhoto, (photo) => photo.attendance, {
    cascade: true,
  })
  photos?: AttendancePhoto[];
}
