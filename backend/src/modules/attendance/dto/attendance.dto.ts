import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceStatus } from '../../../database/entities/attendance.entity';

export class CreateAttendanceDto {
  @ApiPropertyOptional({ description: 'Optional notes about attendance' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiPropertyOptional({ example: 'Home Office' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  workLocation?: string;
}

export class CheckOutDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class AttendanceQueryDto {
  @ApiPropertyOptional({ description: 'Filter by employee ID' })
  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @ApiPropertyOptional({ description: 'Filter by department ID' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ description: 'Filter by date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ description: 'Start date for range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ enum: AttendanceStatus })
  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number;
}

export class AttendancePhotoResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  originalFilename!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty()
  uploadedAt!: Date;
}

export class AttendanceResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  employeeId!: string;

  @ApiProperty()
  employeeName!: string;

  @ApiProperty()
  employeeCode!: string;

  @ApiProperty()
  attendanceDate!: Date;

  @ApiProperty()
  checkInAt!: Date;

  @ApiPropertyOptional()
  checkOutAt?: Date;

  @ApiProperty({ enum: AttendanceStatus })
  status!: AttendanceStatus;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional()
  workLocation?: string;

  @ApiProperty({ type: [AttendancePhotoResponseDto] })
  photos!: AttendancePhotoResponseDto[];

  @ApiProperty()
  createdAt!: Date;
}

export class PaginatedAttendanceDto {
  @ApiProperty({ type: [AttendanceResponseDto] })
  items!: AttendanceResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

export class AttendanceSummaryDto {
  @ApiProperty()
  totalPresent!: number;

  @ApiProperty()
  totalAbsent!: number;

  @ApiProperty()
  totalLeave!: number;

  @ApiProperty()
  totalSick!: number;

  @ApiProperty()
  period!: string;
}
