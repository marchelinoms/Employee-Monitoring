import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserPayloadDto } from '../../modules/auth/dto';

export const CurrentUser = createParamDecorator(
  (data: keyof UserPayloadDto | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as UserPayloadDto;

    if (data) {
      return user?.[data];
    }

    return user;
  },
);
