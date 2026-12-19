import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  root() {
    return {
      name: 'DZ Store API',
      status: 'ok',
      docs: '/api/health',
      note: 'Sawa9ly integration runs only through configured official API credentials. No scraping.',
    };
  }
}
