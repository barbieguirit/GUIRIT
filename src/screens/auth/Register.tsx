// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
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
import { resetRegister, userRegister } from '../../app/reducers/auth';
import { showAuth } from '../../app/reducers/ui';
import CustomTextInput from '../../components/CustomTextInput';
import { ROUTES } from '../../utils';

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  blush: '#C4A0A0',
  sage: '#5C7A5A',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
  placeholder: '#BDBDBD',
};

const getStrength = pass => {
  if (!pass) return { level: 0, label: '', color: 'transparent' };
  if (pass.length < 5) return { level: 1, label: 'Weak', color: '#c1474a' };
  if (pass.length < 9) return { level: 2, label: 'Fair', color: C.blush };
  if (pass.length < 12) return { level: 3, label: 'Good', color: C.sage };
  return { level: 4, label: 'Strong', color: '#3F6B3C' };
};

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [cpassFocused, setCpassFocused] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  const navigation = useNavigation();
  const dispatch = useDispatch();
  const strength = getStrength(password);

  const {
    isLoading = false,
    isError = false,
    errorMessage = null,
    isLoggedIn = false,
  } = useSelector(state => state.auth || {});

  useEffect(() => {
    dispatch(resetRegister());
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, delay: 80, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, delay: 80, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      Alert.alert('Welcome', 'Your account is ready. Start shopping!');
      dispatch(resetRegister());
      dispatch(showAuth(false));
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isError && errorMessage) Alert.alert('Registration failed', errorMessage);
  }, [isError, errorMessage]);

  const handleRegister = () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert('Incomplete', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    if (!agreedToTerms) {
      Alert.alert('Terms required', 'Please agree to the Terms and Privacy Policy.');
      return;
    }
    dispatch(userRegister({ email, username: email, password }));
  };

  const passwordsMatch =
    confirmPassword.length > 0 && confirmPassword === password;

  return (
    <KeyboardAvoidingView
      style={st.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={st.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={st.backBtn}
          onPress={() => navigation.navigate(ROUTES.LOGIN)}
          activeOpacity={0.8}
        >
          <Text style={st.backTxt}>← Back to sign in</Text>
        </TouchableOpacity>

        <View style={st.hero}>
          <View style={st.heroGlow} pointerEvents="none" />
          <TouchableOpacity activeOpacity={0.8} onLongPress={() => navigation.navigate(ROUTES.DEBUG_HOST)}>
            <Text style={st.brand}>VERABELLE</Text>
          </TouchableOpacity>
          <Text style={st.tagline}>Join us — save favorites & track orders</Text>
        </View>

        <Animated.View
          style={[
            st.form,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <Text style={st.heading}>Create account</Text>
          <Text style={st.subheading}>Free to join. Checkout faster next time.</Text>

          <View style={st.fieldWrap}>
            <Text style={st.label}>Email</Text>
            <View style={[st.inputShell, emailFocused && st.inputShellFocused]}>
              <CustomTextInput
                placeholder="you@email.com"
                placeholderTextColor={C.placeholder}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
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
                placeholder="Create a strong password"
                placeholderTextColor={C.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                containerStyle={st.inputInner}
                textStyle={st.inputText}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
              />
            </View>
            {password.length > 0 && (
              <View style={st.strengthWrap}>
                <View style={st.strengthBar}>
                  {[1, 2, 3, 4].map(i => (
                    <View
                      key={i}
                      style={[
                        st.strengthSeg,
                        i <= strength.level && {
                          backgroundColor: strength.color,
                          opacity: 1,
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[st.strengthLabel, { color: strength.color }]}>
                  {strength.label}
                </Text>
              </View>
            )}
          </View>

          <View style={st.fieldWrap}>
            <Text style={st.label}>Confirm password</Text>
            <View style={[st.inputShell, cpassFocused && st.inputShellFocused]}>
              <CustomTextInput
                placeholder="Repeat your password"
                placeholderTextColor={C.placeholder}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                containerStyle={st.inputInner}
                textStyle={st.inputText}
                onFocus={() => setCpassFocused(true)}
                onBlur={() => setCpassFocused(false)}
              />
            </View>
            {confirmPassword.length > 0 && (
              <Text
                style={[
                  st.matchHint,
                  { color: passwordsMatch ? C.sage : '#c1474a' },
                ]}
              >
                {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={st.termsRow}
            onPress={() => setAgreedToTerms(!agreedToTerms)}
            activeOpacity={0.75}
          >
            <View style={[st.checkbox, agreedToTerms && st.checkboxChecked]}>
              {agreedToTerms && <Text style={st.checkmark}>✓</Text>}
            </View>
            <Text style={st.termsText}>
              I agree to the <Text style={st.termsLink}>Terms of Service</Text> and{' '}
              <Text style={st.termsLink}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[st.ctaBtn, isLoading && st.ctaBtnDisabled]}
            activeOpacity={0.9}
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={C.white} />
            ) : (
              <Text style={st.ctaBtnText}>Create account</Text>
            )}
          </TouchableOpacity>

          <View style={st.footerRow}>
            <Text style={st.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.LOGIN)}>
              <Text style={st.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  scroll: { flexGrow: 1, paddingBottom: 32 },

  backBtn: {
    alignSelf: 'flex-start',
    marginTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 20,
    marginLeft: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1, 
    borderColor: C.border,
    borderRadius: 2,
  },
  backTxt: { fontSize: 12, fontWeight: '700', color: C.black },

  hero: {
    backgroundColor: C.black,
    marginHorizontal: 16,
    borderRadius: 2,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 24,
  },
  heroGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(143,175,140,0.12)',
    bottom: -30,
    left: -20,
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

  form: { paddingHorizontal: 24 },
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
    marginBottom: 24,
  },

  fieldWrap: { marginBottom: 16 },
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

  strengthWrap: { marginTop: 10 },
  strengthBar: { flexDirection: 'row', gap: 4 },
  strengthSeg: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: C.border,
    opacity: 0.6,
  },
  strengthLabel: { fontSize: 11, fontWeight: '700', marginTop: 6 },

  matchHint: { fontSize: 12, fontWeight: '600', marginTop: 8 },

  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 22,
    marginTop: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  checkboxChecked: { backgroundColor: C.black },
  checkmark: { color: C.white, fontSize: 11, fontWeight: '900' },
  termsText: { flex: 1, fontSize: 12, color: C.inkSoft, lineHeight: 18 },
  termsLink: { fontWeight: '800', color: C.black },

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

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 8,
  },
  footerText: { fontSize: 13, color: C.inkSoft },
  footerLink: { fontSize: 13, fontWeight: '800', color: C.black },
});

export default Register;
