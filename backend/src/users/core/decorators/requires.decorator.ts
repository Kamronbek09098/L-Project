import { SetMetadata } from '@nestjs/common';

export const RequiresKey = 'permission';
export const Requires = (value: string) => SetMetadata(RequiresKey, value);
