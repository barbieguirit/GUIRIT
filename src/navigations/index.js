import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Platform, StatusBar, useColorScheme } from 'react-native';

import AuthNav from './AuthNav';
import MainNav from './MainNav';
import { ROUTES } from '../utils';

export default () => {
  const isDarkMode = useColorScheme() === 'dark';
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [postLoginRoute, setPostLoginRoute] = useState(ROUTES.HOME);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor('#000000', true);
    }

    StatusBar.setBarStyle('dark-content', true);
  }, [isDarkMode]);

  return (
    <NavigationContainer>
      {isLoggedIn ? (
        <MainNav initialRouteName={postLoginRoute} />
      ) : (
        <AuthNav
          onLoginSuccess={(targetRoute = ROUTES.HOME) => {
            setPostLoginRoute(targetRoute);
            setIsLoggedIn(true);
          }}
        />
      )}
    </NavigationContainer>
  );
};
