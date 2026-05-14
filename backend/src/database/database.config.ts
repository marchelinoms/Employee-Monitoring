import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import {
  User,
  Employee,
  Department,
  Attendance,
  AttendancePhoto,
  RefreshToken,
  AuditLog,
} from './entities';

export const databaseEntities = [
  User,
  Employee,
  Department,
  Attendance,
  AttendancePhoto,
  RefreshToken,
  AuditLog,
];

type SupportedDatabaseType = 'mssql' | 'sqljs';

interface DatabaseSettings {
  nodeEnv?: string;
  type?: string;
  host?: string;
  port?: number | string;
  name?: string;
  user?: string;
  password?: string;
  file?: string;
}

function resolveDatabaseType(databaseType: string | undefined, nodeEnv: string): SupportedDatabaseType {
  const normalized = databaseType?.toLowerCase();

  if (normalized === 'mssql' || normalized === 'sqljs') {
    return normalized;
  }

  return nodeEnv === 'development' ? 'sqljs' : 'mssql';
}

export function createDatabaseOptions(settings: DatabaseSettings): DataSourceOptions {
  const nodeEnv = settings.nodeEnv ?? 'development';
  const databaseType = resolveDatabaseType(settings.type, nodeEnv);
  const synchronize = nodeEnv === 'development';
  const logging = nodeEnv === 'development';

  if (databaseType === 'sqljs') {
    const location = resolve(process.cwd(), settings.file ?? '.data/employee-monitoring.sqlite');
    mkdirSync(dirname(location), { recursive: true });

    return {
      type: 'sqljs',
      location,
      autoSave: true,
      entities: databaseEntities,
      migrations: ['dist/database/migrations/*.js'],
      synchronize,
      logging,
    };
  }

  return {
    type: 'mssql',
    host: settings.host ?? 'localhost',
    port: Number(settings.port ?? 1433),
    username: settings.user ?? 'sa',
    password: settings.password ?? 'change_me',
    database: settings.name ?? 'employee_monitoring',
    entities: databaseEntities,
    migrations: ['dist/database/migrations/*.js'],
    synchronize,
    logging,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
  };
}