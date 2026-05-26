import { LogBox } from 'react-native';

// Suppress Firebase namespaced API deprecation warnings.
// These are warnings only and do not affect functionality.
// Remove once @react-native-firebase is upgraded to v22+.
LogBox.ignoreLogs([
  'This method is deprecated (as well as all React Native Firebase namespaced API)',
  'InteractionManager has been deprecated',
  'SafeAreaView has been deprecated',
]);

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import crashlytics from '@react-native-firebase/crashlytics';

import configureStore from './src/app/reducers';
import rootSaga from './src/app/sagas';
import AppNavigationNi from './src/navigations';
import { notificationService } from './src/utils/notifications';
import './src/firebase/init';

const { store, persistor, runSaga } = configureStore();
runSaga(rootSaga);

const App = () => {
  useEffect(() => {
    crashlytics().setCrashlyticsCollectionEnabled(true);

    notificationService.init().catch(e =>
      console.warn('[App] Notification init failed:', e.message),
    );
  }, []);

  return (
    <Provider store={store}>
      <PersistGate persistor={persistor}>
        <View style={{ flex: 1 }}>
          <AppNavigationNi />
        </View>
      </PersistGate>
    </Provider>
  );
};

export default App;