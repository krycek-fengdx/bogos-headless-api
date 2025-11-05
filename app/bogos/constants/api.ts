import {APP_ENV} from '../types/bogos';
export const API_GET_LOCATION = 'https://geoip.secomtech.com/?json';

export const API_BOGOS_PARTNER = {
  [APP_ENV.PRODUCTION]: 'https://api.freegifts.io/api-partner',
  [APP_ENV.DEVELOPMENT]: '',
  [APP_ENV.TEST]: 'http://localhost:4000/api-partner',
};
