// @ts-nocheck

import { all } from 'redux-saga/effects';
import { userLogin, userRegister, userSocialLogin } from './auth';

export default function* rootSaga() {
  yield all([userLogin(), userRegister(), userSocialLogin()]);
}