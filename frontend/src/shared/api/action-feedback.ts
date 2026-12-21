import axios from 'axios';
import { notify } from '../notifications/notify';
import { errorMessage } from './account-api';

export function needsLogin(error: unknown) {
  return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0);
}

export function isValidationError(error: unknown) {
  return axios.isAxiosError(error) && [400, 422].includes(error.response?.status ?? 0);
}

export function notifyFailure(error: unknown) {
  notify.error(errorMessage(error));
}

export function notifyFormFailure(error: unknown) {
  if (!isValidationError(error)) notifyFailure(error);
}
