import { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import CustomButton from '../../components/CustomButton';
import CustomTextInput
  from '../../components/CustomTextInput';
import { IMG, ROUTES } from '../../utils';

const Login = ({ onLoginSuccess }) => {
  // GETTER //SETTER
  const [emailAdd, setEmailAdd] = useState('');
  const [password, setPassword] = useState('');

  const navigation = useNavigation();

  //   useEffect(() => {}, [emailAdd, password]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Image
          source={{ uri: IMG.LOGO }}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>
          Login to continue
        </Text>

        <View style={styles.inputWrapper}>
          <CustomTextInput
            label={'Email Address'}
            placeholder={'Email Address'}
            value={val => setEmailAdd(val)}
            containerStyle={styles.inputContainer}
            labelStyle={styles.inputLabel}
            textStyle={styles.inputText}
          />

          <CustomTextInput
            label={'Password'}
            placeholder={'Password'}
            value={val => setPassword(val)}
            containerStyle={styles.inputContainer}
            labelStyle={styles.inputLabel}
            textStyle={styles.inputText}
          />
        </View>

        <CustomButton
          label={'LOGIN'}
          containerStyle={styles.loginButton}
          textStyle={styles.loginButtonText}
          onPress={() => {
            if (emailAdd.trim() === '' || password.trim() === '') {
              Alert.alert(
                'Incorrect Credentials',
                'Please enter email and password.',
              );
              return;
            }

            // Change target route to ROUTES.PROFILE if you want Profile first.
            onLoginSuccess?.(ROUTES.HOME);
          }}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>
            Not registered yet?
          </Text>
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() =>
              navigation.navigate(ROUTES.REGISTER)
            }
          >
            <Text style={styles.registerText}>
              Register
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f7fb',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    alignSelf: 'center',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  inputWrapper: {
    marginTop: 26,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  inputText: {
    fontSize: 18,
    color: '#0f172a',
  },
  loginButton: {
    marginTop: 8,
    marginBottom: 20,
    width: '100%',
    backgroundColor: '#f82d63',
    borderRadius: 10,
  },
  loginButtonText: {
    color: '#ffffff',
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 0.4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#334155',
    fontSize: 14,
  },
  registerButton: {
    marginLeft: 5,
  },
  registerText: {
    color: '#dc2626',
    fontWeight: '800',
    fontSize: 14,
  },
});

export default Login;
