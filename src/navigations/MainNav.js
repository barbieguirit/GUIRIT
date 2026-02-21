import { createStackNavigator } from '@react-navigation/stack';
import { ROUTES } from '../utils';

import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createStackNavigator();

const MainNavigation = ({ initialRouteName = ROUTES.HOME }) => {
  return (
    <Stack.Navigator initialRouteName={initialRouteName}>
      <Stack.Screen name={ROUTES.HOME} component={HomeScreen} />
      <Stack.Screen name={ROUTES.PROFILE} component={ProfileScreen} />
    </Stack.Navigator>
  );
};

export default MainNavigation;
