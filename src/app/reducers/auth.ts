// @ts-nocheck

import {
  USER_LOGIN,
  USER_LOGIN_COMPLETED,
  USER_LOGIN_ERROR,
  USER_LOGIN_REQUEST,
  USER_LOGIN_RESET,
  USER_REGISTER,
  USER_REGISTER_COMPLETED,
  USER_REGISTER_ERROR,
  USER_REGISTER_REQUEST,
  USER_REGISTER_RESET,
  USER_LOGOUT,
  USER_SOCIAL_LOGIN_REQUEST,
  USER_SOCIAL_LOGIN_COMPLETED,
  USER_SOCIAL_LOGIN_ERROR,
} from '../action';

const INITIAL_STATE = {
  data: null,
  isLoading: false,
  isError: false,
  errorMessage: null,
  isLoggedIn: false,
};

export default function reducer(state = INITIAL_STATE, action) {
  console.log(action.type);
  switch (action.type) {
    case USER_LOGIN_REQUEST:
      return {
        ...state,
        data: null,
        isLoading: true,
        isError: false,
        errorMessage: null,
      };

    case USER_LOGIN_COMPLETED:
      return {
        ...state,
        data: action.payload,
        isLoading: false,
        isError: false,
        isLoggedIn: true,
        errorMessage: null,
      };

    case USER_LOGIN_ERROR:
      return {
        ...state,
        data: null,
        isLoading: false,
        isError: true,
        isLoggedIn: false,
        errorMessage: action.payload,
      };

    case USER_LOGIN_RESET:
      return {
        ...state,
        isLoading: false,
        isError: false,
        errorMessage: null,
      };

    case USER_REGISTER_REQUEST:
      return {
        ...state,
        data: null,
        isLoading: true,
        isError: false,
        errorMessage: null,
      };

    case USER_REGISTER_COMPLETED:
      return {
        ...state,
        data: action.payload,
        isLoading: false,
        isError: false,
        isLoggedIn: true,
        errorMessage: null,
      };

    case USER_REGISTER_ERROR:
      return {
        ...state,
        data: null,
        isLoading: false,
        isError: true,
        isLoggedIn: false,
        errorMessage: action.payload,
      };

    case USER_REGISTER_RESET:
      return {
        ...state,
        isLoading: false,
        isError: false,
        errorMessage: null,
      };

    case USER_LOGOUT:
      return INITIAL_STATE;

    case USER_SOCIAL_LOGIN_REQUEST:
      return { ...state, data: null, isLoading: true, isError: false, errorMessage: null };

    case USER_SOCIAL_LOGIN_COMPLETED:
      return { ...state, data: action.payload, isLoading: false, isError: false, isLoggedIn: true, errorMessage: null };

    case USER_SOCIAL_LOGIN_ERROR:
      return { ...state, data: null, isLoading: false, isError: true, isLoggedIn: false, errorMessage: action.payload };

    default:
      return state;
  }
}

export const userLogin = payload => ({
  type: USER_LOGIN,
  payload,
});

export const userRegister = payload => ({
  type: USER_REGISTER,
  payload,
});

export const resetLogin = () => ({
  type: USER_LOGIN_RESET,
});

export const resetRegister = () => ({
  type: USER_REGISTER_RESET,
});

export const userLogout = () => ({
  type: USER_LOGOUT,
});

export const userSocialLogin = payload => ({
  type: 'USER_SOCIAL_LOGIN',
  payload,
});