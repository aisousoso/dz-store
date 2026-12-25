import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  root() {
    return {
      name: 'Sahlhadz API',
      status: 'ok',
      docs: '/api/health',
    };
  }
}
