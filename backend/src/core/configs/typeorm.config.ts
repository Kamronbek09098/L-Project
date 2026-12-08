import { TypeOrmModuleOptions } from '@nestjs/typeorm';

const TypeormConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  url: 'postgresql://postgres:123@localhost:5432/exam',
  synchronize: true,
  entities: ['./dist/**/*.entity.js']
};

export default TypeormConfig;




