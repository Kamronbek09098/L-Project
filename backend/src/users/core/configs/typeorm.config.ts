import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import Entities from './entities.js';

const TypeormConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL || 'postgresql://postgres:123@localhost:5432/tilyor',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
  schema: 'users',
  synchronize: true,
  entities: Entities,
  autoLoadEntities: true,
};

export default TypeormConfig;
