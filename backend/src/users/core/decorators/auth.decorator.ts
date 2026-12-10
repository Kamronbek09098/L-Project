import { SetMetadata } from '@nestjs/common';

export const AuthKey = 'auth';
export const Auth = () => SetMetadata(AuthKey, true);
