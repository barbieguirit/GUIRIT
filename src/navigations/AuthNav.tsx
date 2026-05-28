// @ts-nocheck

import { createStackNavigator } from '@react-navigation/stack';

import { ROUTES } from '../utils';

import Login from '../screens/auth/Login';
import Register from '../screens/auth/Register';
import DebugHostScreen from '../screens/DebugHostScreen';

const Stack = createStackNavigator();

const AuthNavigation = () => {
  return (
    <Stack.Navigator
      initialRouteName={ROUTES.LOGIN}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name={ROUTES.LOGIN} component={Login} />
      <Stack.Screen name={ROUTES.REGISTER} component={Register} />
      <Stack.Screen name={ROUTES.DEBUG_HOST} component={DebugHostScreen} />
    </Stack.Navigator>
  );
};

export default AuthNavigation;