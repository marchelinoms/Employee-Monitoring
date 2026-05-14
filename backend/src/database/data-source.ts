import { DataSource, DataSourceOptions } from 'typeorm';
import { createDatabaseOptions } from './database.config';

export const dataSourceOptions: DataSourceOptions = createDatabaseOptions({
  nodeEnv: process.env.NODE_ENV,
  type: process.env.DB_TYPE,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  name: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  file: process.env.DB_FILE,
});

export const AppDataSource = new DataSource(dataSourceOptions);