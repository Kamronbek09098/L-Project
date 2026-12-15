import './env.js';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import Start from './users/core/configs/start.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await Start(app);
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
