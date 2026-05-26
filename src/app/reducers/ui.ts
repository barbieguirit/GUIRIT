// @ts-nocheck

// UI reducer for simple UI flags
const SHOW_AUTH = 'SHOW_AUTH';

const INITIAL_STATE = {
  showAuth: false,
};

export default function reducer(state = INITIAL_STATE, action) {
  switch (action.type) {
    case SHOW_AUTH:
      return { ...state, showAuth: !!action.payload };
    default:
      return state;
  }
}

export const showAuth = flag => ({ type: SHOW_AUTH, payload: !!flag });