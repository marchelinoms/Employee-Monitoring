import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { Attendance } from '../../database/entities/attendance.entity';
import { AttendancePhoto } from '../../database/entities/attendance-photo.entity';
import { Employee } from '../../database/entities/employee.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { FilesModule } from '../files/files.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attendance, AttendancePhoto, Employee, AuditLog]),
    FilesModule,
    AuthModule,
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}