import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { buildDataSourceEnvOptions } from './typeorm.config';

loadEnv();

export const AppDataSource = new DataSource(buildDataSourceEnvOptions());
