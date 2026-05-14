import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import {
  CreateAttendanceDto,
  CheckOutDto,
  AttendanceQueryDto,
  AttendanceResponseDto,
  PaginatedAttendanceDto,
  AttendanceSummaryDto,
} from './dto';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles, CurrentUser } from '../../common/decorators';
import { UserRole } from '../../database/entities/user.entity';
import { UserPayloadDto } from '../auth/dto';

@ApiTags('Attendance')
@ApiBearerAuth()
@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('check-in')
  @UseInterceptors(FileInterceptor('photo'))
  @ApiOperation({ summary: 'Employee check-in with optional photo' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        notes: { type: 'string' },
        workLocation: { type: 'string' },
        photo: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Check-in successful', type: AttendanceResponseDto })
  @ApiResponse({ status: 400, description: 'Already checked in today' })
  async checkIn(
    @CurrentUser() user: UserPayloadDto,
    @Body() dto: CreateAttendanceDto,
    @UploadedFile() photo?: Express.Multer.File,
  ): Promise<AttendanceResponseDto> {
    return this.attendanceService.checkIn(user.id, dto, photo);
  }

  @Post('check-out')
  @ApiOperation({ summary: 'Employee check-out' })
  @ApiResponse({ status: 200, description: 'Check-out successful', type: AttendanceResponseDto })
  @ApiResponse({ status: 400, description: 'No check-in found or already checked out' })
  async checkOut(
    @CurrentUser() user: UserPayloadDto,
    @Body() dto?: CheckOutDto,
  ): Promise<AttendanceResponseDto> {
    return this.attendanceService.checkOut(user.id, dto);
  }

  @Post(':id/upload-photo')
  @UseInterceptors(FileInterceptor('photo'))
  @ApiOperation({ summary: 'Upload additional photo to attendance' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'id', description: 'Attendance UUID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['photo'],
      properties: {
        photo: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Photo uploaded', type: AttendanceResponseDto })
  async uploadPhoto(
    @CurrentUser() user: UserPayloadDto,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() photo: Express.Multer.File,
  ): Promise<AttendanceResponseDto> {
    return this.attendanceService.uploadPhoto(user.id, id, photo);
  }

  @Get('today')
  @ApiOperation({ summary: 'Get today attendance status' })
  @ApiResponse({ status: 200, description: 'Today status', type: AttendanceResponseDto })
  async getTodayStatus(
    @CurrentUser() user: UserPayloadDto,
  ): Promise<AttendanceResponseDto | null> {
    return this.attendanceService.getTodayStatus(user.id);
  }

  @Get('my-history')
  @ApiOperation({ summary: 'Get my attendance history' })
  @ApiResponse({ status: 200, description: 'Attendance history', type: PaginatedAttendanceDto })
  async getMyHistory(
    @CurrentUser() user: UserPayloadDto,
    @Query() query: AttendanceQueryDto,
  ): Promise<PaginatedAttendanceDto> {
    return this.attendanceService.findMyAttendance(user.id, query);
  }

  @Get('summary')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get attendance summary (HR/Admin only)' })
  @ApiQuery({ name: 'startDate', required: true, example: '2024-01-01' })
  @ApiQuery({ name: 'endDate', required: true, example: '2024-01-31' })
  @ApiQuery({ name: 'departmentId', required: false })
  @ApiResponse({ status: 200, description: 'Attendance summary', type: AttendanceSummaryDto })
  async getSummary(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('departmentId') departmentId?: string,
  ): Promise<AttendanceSummaryDto> {
    return this.attendanceService.getSummary(startDate, endDate, departmentId);
  }

  @Get()
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all attendance records (HR/Admin only)' })
  @ApiResponse({ status: 200, description: 'Attendance list', type: PaginatedAttendanceDto })
  async findAll(@Query() query: AttendanceQueryDto): Promise<PaginatedAttendanceDto> {
    return this.attendanceService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get attendance details (HR/Admin only)' })
  @ApiParam({ name: 'id', description: 'Attendance UUID' })
  @ApiResponse({ status: 200, description: 'Attendance details', type: AttendanceResponseDto })
  @ApiResponse({ status: 404, description: 'Attendance not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<AttendanceResponseDto> {
    return this.attendanceService.findOne(id);
  }
}