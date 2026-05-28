// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import { getAuth, GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { resetLogin, userLogin, userSocialLogin } from '../../app/reducers/auth';
import { showAuth } from '../../app/reducers/ui';
import CustomTextInput from '../../components/CustomTextInput';
import { ROUTES } from '../../utils';

GoogleSignin.configure({
  webClientId: '12296552417-rg2p572j9n96affe3d3ds02kd5bk5kfn.apps.googleusercontent.com',
  offlineAccess: true,
  scopes: ['profile', 'email'],
  forceCodeForRefreshToken: true,
});

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  blush: '#C4A0A0',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
  placeholder: '#BDBDBD',
};

type AuthState = {
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string | null;
  isLoggedIn?: boolean;
};

type GoogleUserInfo = {
  data?: { idToken?: string | null; accessToken?: string | null };
  idToken?: string | null;
  accessToken?: string | null;
  authentication?: { idToken?: string | null; accessToken?: string | null };
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginRequested, setLoginRequested] = useState(false);

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(24));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, delay: 80, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, delay: 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();
  const {
    isLoading = false,
    isError = false,
    errorMessage = null,
    isLoggedIn = false,
  } = useSelector((state: { auth?: AuthState } & Record<string, unknown>) => state.auth || {});

  useEffect(() => {
    dispatch(resetLogin());
    setLoginRequested(false);
  }, []);

  useEffect(() => {
    if (isLoggedIn && loginRequested) {
      Alert.alert('Welcome', 'You are signed in. Happy shopping!');
      dispatch(resetLogin());
      dispatch(showAuth(false));
    }
  }, [dispatch, isLoggedIn, loginRequested]);

  useEffect(() => {
    if (isError && errorMessage) Alert.alert('Sign in failed', errorMessage);
  }, [isError, errorMessage]);

  const handleLogin = () => {
    if (!email || !password) {
      Alert.alert('Missing details', 'Please enter your email and password.');
      return;
    }
    setLoginRequested(true);
    dispatch(userLogin({ email, username: email, password }));
  };

  const handleGoogleSignIn = async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = (await GoogleSignin.signIn()) as GoogleUserInfo;

      const idToken =
        userInfo?.data?.idToken ||
        userInfo?.idToken ||
        userInfo?.authentication?.idToken ||
        null;

      const accessToken =
        userInfo?.data?.accessToken ||
        userInfo?.accessToken ||
        userInfo?.authentication?.accessToken ||
        null;

      if (!idToken && !accessToken) {
        throw new Error(
          'No idToken or accessToken from Google Sign-In. Check webClientId and Firebase OAuth setup.',
        );
      }

      const googleCredential = GoogleAuthProvider.credential(idToken, accessToken);
      const firebaseUser = await signInWithCredential(getAuth(), googleCredential);

      setLoginRequested(true);

      dispatch(
        userSocialLogin({
          idToken,
          email: firebaseUser.user.email,
          displayName: firebaseUser.user.displayName,
          photoURL: firebaseUser.user.photoURL,
        }),
      );
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return;
      if (error.code === statusCodes.IN_PROGRESS) return;
      const msg = error.message || JSON.stringify(error);
      Alert.alert('Google sign-in failed', msg);
    }
  };

  const continueAsGuest = () => {
    dispatch(showAuth(false));
  };

  return (
    <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={st.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={st.topBar}>
          <TouchableOpacity style={st.backBtn} onPress={() => dispatch(showAuth(false))} activeOpacity={0.8}>
            <Text style={st.backTxt}>← Back to shop</Text>
          </TouchableOpacity>
        </View>

        <View style={st.hero}>
          <View style={st.heroGlow} pointerEvents="none" />
          <TouchableOpacity activeOpacity={0.8} onLongPress={() => navigation.navigate(ROUTES.DEBUG_HOST)}>
            <Text style={st.brand}>VERABELLE</Text>
          </TouchableOpacity>
          <Text style={st.tagline}>Sign in to track orders & checkout faster</Text>
        </View>

        <Animated.View style={[st.form, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={st.heading}>Welcome back</Text>
          <Text style={st.subheading}>Your bag and orders sync when you sign in.</Text>

          <View style={st.fieldWrap}>
            <Text style={st.label}>Email</Text>
            <View style={[st.inputShell, emailFocused && st.inputShellFocused]}>
              <CustomTextInput
                placeholder="you@email.com"
                placeholderTextColor={C.placeholder}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                label=""
                labelStyle={st.hiddenLabel}
                containerStyle={st.inputInner}
                textStyle={st.inputText}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
              />
            </View>
          </View>

          <View style={st.fieldWrap}>
            <Text style={st.label}>Password</Text>
            <View style={[st.inputShell, passFocused && st.inputShellFocused]}>
              <CustomTextInput
                placeholder="Your password"
                placeholderTextColor={C.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                keyboardType="default"
                label=""
                labelStyle={st.hiddenLabel}
                containerStyle={st.inputInner}
                textStyle={st.inputText}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
              />
            </View>
          </View>

          <View style={st.rememberRow}>
            <TouchableOpacity
              style={st.rememberLeft}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <View style={[st.checkbox, rememberMe && st.checkboxChecked]}>
                {rememberMe && <Text style={st.checkmark}>✓</Text>}
              </View>
              <Text style={st.rememberText}>Remember me</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Alert.alert('Reset password', 'Password reset coming soon.')}>
              <Text style={st.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[st.ctaBtn, isLoading && st.ctaBtnDisabled]}
            activeOpacity={0.9}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? <ActivityIndicator size="small" color={C.white} /> : <Text style={st.ctaBtnText}>Sign in</Text>}
          </TouchableOpacity>

          <View style={st.dividerRow}>
            <View style={st.dividerLine} />
            <Text style={st.dividerText}>or</Text>
            <View style={st.dividerLine} />
          </View>

          <TouchableOpacity style={st.googleBtn} activeOpacity={0.9} onPress={handleGoogleSignIn} disabled={isLoading}>
            <Text style={st.googleIcon}>G</Text>
            <Text style={st.googleBtnText}>Continue with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity style={st.guestBtn} onPress={continueAsGuest} activeOpacity={0.8}>
            <Text style={st.guestBtnText}>Browse as guest</Text>
          </TouchableOpacity>

          <View style={st.footerRow}>
            <Text style={st.footerText}>New to VeraBelle? </Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.REGISTER)}>
              <Text style={st.footerLink}>Create account</Text>
            </TouchableOpacity>
          </View>

          <Text style={st.legal}>By signing in you agree to our Terms & Privacy Policy.</Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  scroll: { flexGrow: 1, paddingBottom: 32 },

  topBar: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 14,
    paddingBottom: 8,
    backgroundColor: C.white,
  },

  backBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 4,
  },
  backTxt: { fontSize: 14, fontWeight: '800', color: C.black },

  hero: {
    backgroundColor: C.black,
    marginHorizontal: 16,
    borderRadius: 2,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 24,
  },
  heroGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(196,160,160,0.15)',
    top: -40,
    right: -30,
  },
  brand: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 4,
    color: C.white,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    lineHeight: 18,
  },

  form: {
    paddingHorizontal: 24,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: C.black,
    marginBottom: 6,
  },
  subheading: {
    fontSize: 13,
    color: C.inkSoft,
    lineHeight: 19,
    marginBottom: 28,
  },

  fieldWrap: { marginBottom: 18 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: C.ink,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  inputShell: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: C.cream,
  },
  inputShellFocused: {
    borderColor: C.black,
    backgroundColor: C.white,
  },
  inputInner: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    minHeight: 44,
  },
  inputText: {
    fontSize: 15,
    color: C.ink,
    paddingVertical: 8,
  },
  hiddenLabel: { display: 'none' },

  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 4,
  },
  rememberLeft: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxChecked: { backgroundColor: C.black },
  checkmark: { color: C.white, fontSize: 11, fontWeight: '900' },
  rememberText: { fontSize: 12, fontWeight: '600', color: C.ink },
  forgotText: { fontSize: 12, fontWeight: '600', color: C.inkSoft },

  ctaBtn: {
    backgroundColor: C.black,
    borderRadius: 2,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  ctaBtnDisabled: { opacity: 0.65 },
  ctaBtnText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    color: C.white,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: C.inkSoft,
    fontWeight: '700',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    height: 50,
    marginBottom: 14,
  },
  googleIcon: { fontSize: 16, fontWeight: '900', color: C.black },
  googleBtnText: { fontSize: 13, fontWeight: '700', color: C.ink },
  guestBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 2,
    backgroundColor: C.cream,
    marginBottom: 18,
  },
  guestBtnText: { fontSize: 12, fontWeight: '700', color: C.ink },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  footerText: { fontSize: 12, color: C.inkSoft },
  footerLink: { fontSize: 12, color: C.black, fontWeight: '800' },
  legal: {
    fontSize: 11,
    color: C.inkSoft,
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
});

export default Login;
