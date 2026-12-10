import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export default async function ConfigureSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Exam')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const doc = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('swagger', app, doc, {
    swaggerOptions: { persistAuthorization: true },
  });
}
