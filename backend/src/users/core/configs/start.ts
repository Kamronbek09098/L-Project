import { INestApplication, ValidationPipe } from '@nestjs/common';
import ConfigureSwagger from './swagger.config.js';

export default async function Start(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: '*',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await ConfigureSwagger(app);
  await app.listen(process.env.PORT || 8888, '0.0.0.0');
}
