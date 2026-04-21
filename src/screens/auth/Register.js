import { useState, useEffect, useRef } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Animated,
} from 'react-native';

import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import CustomTextInput from '../../components/CustomTextInput';
import { ROUTES } from '../../utils';
import { userRegister, resetRegister } from '../../app/reducers/auth';

// ─── Palette (matching Login) ─────────────────────────────────────
const CORAL       = '#2f4256';
const CORAL_DARK  = '#E86B54';
const WHITE       = '#f5c2c2';
const OFF_WHITE   = '#FAFAFA';
const GREY        = '#9AA0A6';
const DARK        = '#2D2D2D';
const INPUT_LINE  = '#E0E0E0';
const PLACEHOLDER = '#BDBDBD';

// ─── Password strength ───────────────────────────────────────────
const getStrength = (pass) => {
  if (!pass)           return { level: 0, label: '',       color: 'transparent' };
  if (pass.length < 5)  return { level: 1, label: 'Weak',   color: '#E25C6A' };
  if (pass.length < 9)  return { level: 2, label: 'Fair',   color: '#E8A0A0' };
  if (pass.length < 12) return { level: 3, label: 'Good',   color: '#5BA99A' };
  return                       { level: 4, label: 'Strong', color: '#7ABFA0' };
};

const Register = () => {
  const [username,        setUsername]        = useState('');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedToTerms,   setAgreedToTerms]   = useState(false);
  const [userFocused,     setUserFocused]     = useState(false);
  const [passFocused,     setPassFocused]     = useState(false);
  const [cpassFocused,    setCpassFocused]    = useState(false);

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const navigation = useNavigation();
  const dispatch   = useDispatch();
  const strength   = getStrength(password);

  const {
    isLoading    = false,
    isError      = false,
    errorMessage = null,
    isLoggedIn   = false,
  } = useSelector(state => state.auth || {});

  // ✅ Clear any leftover error state when screen opens
  useEffect(() => {
    dispatch(resetRegister());
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 820, delay: 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 820, delay: 100, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      Alert.alert('Welcome!', 'Your account has been created.');
      dispatch(resetRegister());
      navigation.reset({ index: 0, routes: [{ name: ROUTES.HOME }] });
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isError && errorMessage) Alert.alert('Registration Failed', errorMessage);
  }, [isError, errorMessage]);

  const handleRegister = () => {
    if (!username || !password || !confirmPassword) {
      Alert.alert('Incomplete', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    if (!agreedToTerms) {
      Alert.alert('Terms Required', 'Please agree to our Terms and Privacy Policy.');
      return;
    }
    dispatch(userRegister({ username, password }));
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Dark Top Section ── */}
        <View style={s.topSection}>
          <View style={s.deco1} />
          <View style={s.deco2} />
          <View style={s.deco3} />
          <View style={s.deco4} />
          <Text style={s.brandName}>VeraBelle</Text>
          <Text style={s.brandSub}>C O L L E C T I O N</Text>
        </View>

        {/* ── Wave Shape ── */}
        <View style={s.waveWrap}>
          <View style={s.waveBump} />
        </View>

        {/* ── White Bottom Section ── */}
        <Animated.View style={[s.bottomSection, {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }]}>

          {/* Heading */}
          <Text style={s.heading}>Create Account</Text>
          <View style={s.headingUnderline} />

          {/* ── Username ── */}
          <View style={s.fieldWrap}>
            <Text style={s.label}>Username</Text>
            <View style={[s.inputShell, userFocused && s.inputShellFocused]}>
              <Text style={s.inputIcon}>👤</Text>
              <CustomTextInput
                placeholder="Enter your username"
                placeholderTextColor={PLACEHOLDER}
                value={username}
                onChangeText={setUsername}
                keyboardType="default"
                containerStyle={s.inputInner}
                textStyle={s.inputText}
                onFocus={() => setUserFocused(true)}
                onBlur={() => setUserFocused(false)}
              />
            </View>
          </View>

          {/* ── Password ── */}
          <View style={s.fieldWrap}>
            <Text style={s.label}>Password</Text>
            <View style={[s.inputShell, passFocused && s.inputShellFocused]}>
              <Text style={s.inputIcon}>🔒</Text>
              <CustomTextInput
                placeholder="Create a strong password"
                placeholderTextColor={PLACEHOLDER}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                containerStyle={s.inputInner}
                textStyle={s.inputText}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
              />
            </View>
            {password.length > 0 && (
              <View style={s.strengthWrap}>
                <View style={s.strengthBar}>
                  {[1, 2, 3, 4].map(i => (
                    <View
                      key={i}
                      style={[
                        s.strengthSeg,
                        i <= strength.level && { backgroundColor: strength.color, opacity: 1 },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[s.strengthLabel, { color: strength.color }]}>
                  {strength.label}
                </Text>
              </View>
            )}
          </View>

          {/* ── Confirm Password ── */}
          <View style={s.fieldWrap}>
            <Text style={s.label}>Confirm Password</Text>
            <View style={[s.inputShell, cpassFocused && s.inputShellFocused]}>
              <Text style={s.inputIcon}>🔒</Text>
              <CustomTextInput
                placeholder="Repeat your password"
                placeholderTextColor={PLACEHOLDER}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                containerStyle={s.inputInner}
                textStyle={s.inputText}
                onFocus={() => setCpassFocused(true)}
                onBlur={() => setCpassFocused(false)}
              />
            </View>
            {confirmPassword.length > 0 && (
              <Text style={[
                s.matchHint,
                { color: confirmPassword === password ? '#7ABFA0' : '#E25C6A' },
              ]}>
                {confirmPassword === password ? '✓ Passwords match' : '✗ Passwords do not match'}
              </Text>
            )}
          </View>

          {/* ── Terms ── */}
          <TouchableOpacity
            style={s.termsRow}
            onPress={() => setAgreedToTerms(!agreedToTerms)}
            activeOpacity={0.75}
          >
            <View style={[s.checkbox, agreedToTerms && s.checkboxChecked]}>
              {agreedToTerms && <Text style={s.checkmark}>✓</Text>}
            </View>
            <Text style={s.termsText}>
              I agree to the{' '}
              <Text style={s.termsLink}>Terms of Service</Text>
              {' '}and{' '}
              <Text style={s.termsLink}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>

          {/* ── Register Button ── */}
          <TouchableOpacity
            style={[s.ctaBtn, isLoading && s.ctaBtnDisabled]}
            activeOpacity={0.82}
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={OFF_WHITE} />
            ) : (
              <Text style={s.ctaBtnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          {/* ── Footer ── */}
          <View style={s.footerRow}>
            <Text style={s.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.LOGIN)}>
              <Text style={s.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: OFF_WHITE },
  scroll: { flexGrow: 1 },

  // ── Dark Top ──
  topSection: {
    backgroundColor: CORAL,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  brandName: {
    fontSize: 36,
    color: WHITE,
    fontFamily: 'BravenRegular',
    letterSpacing: 2,
    zIndex: 10,
  },
  brandSub: {
    fontFamily: 'DM Sans',
    fontSize: 10,
    color: '#d5e3de',
    letterSpacing: 6,
    zIndex: 10,
  },

  // Decorative circles
  deco1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)', top: -60, left: -60 },
  deco2: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)', top: 10, right: -40 },
  deco3: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.10)', bottom: 20, left: 20 },
  deco4: { position: 'absolute', width: 80, height: 80, borderRadius: 40, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.10)', bottom: -10, right: 60 },

  // ── Wave ──
  waveWrap: { backgroundColor: CORAL, height: 50, position: 'relative' },
  waveBump: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 50, backgroundColor: OFF_WHITE, borderTopLeftRadius: 40, borderTopRightRadius: 40 },

  // ── Bottom Section ──
  bottomSection: { backgroundColor: OFF_WHITE, paddingHorizontal: 28, paddingBottom: 40, flex: 1 },

  heading: { fontSize: 28, fontWeight: '800', color: DARK, fontFamily: 'DM Sans', marginBottom: 6, marginTop: 8 },
  headingUnderline: { width: 40, height: 2, backgroundColor: CORAL, borderRadius: 2, marginBottom: 24 },

  // Fields
  fieldWrap: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: DARK, fontFamily: 'DM Sans', marginBottom: 8 },
  inputShell: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: INPUT_LINE, paddingBottom: 8, paddingHorizontal: 2 },
  inputShellFocused: { borderBottomColor: CORAL },
  inputIcon: { fontSize: 16, marginRight: 10, opacity: 0.5 },
  inputInner: { flex: 1, backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0, paddingVertical: 0, minHeight: 36 },
  inputText: { fontSize: 15, color: DARK, fontFamily: 'DM Sans', paddingVertical: 4 },

  // Strength
  strengthWrap: { marginTop: 8 },
  strengthBar: { flexDirection: 'row', gap: 4 },
  strengthSeg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: '#E0E0E0', opacity: 0.5 },
  strengthLabel: { fontFamily: 'DM Sans', fontSize: 11, fontWeight: '600', marginTop: 4 },

  matchHint: { fontFamily: 'DM Sans', fontSize: 12, marginTop: 6 },

  // Terms
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 24 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: CORAL, alignItems: 'center', justifyContent: 'center', marginTop: 1, flexShrink: 0 },
  checkboxChecked: { backgroundColor: CORAL },
  checkmark: { color: OFF_WHITE, fontSize: 11, fontWeight: '900' },
  termsText: { flex: 1, fontFamily: 'DM Sans', fontSize: 12, color: GREY, lineHeight: 18 },
  termsLink: { fontFamily: 'DM Sans', fontWeight: '700', color: CORAL },

  // Button
  ctaBtn: { backgroundColor: CORAL, borderRadius: 30, height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: 24, shadowColor: CORAL_DARK, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 },
  ctaBtnDisabled: { opacity: 0.68 },
  ctaBtnText: { fontSize: 17, fontWeight: '700', color: WHITE, fontFamily: 'DM Sans', letterSpacing: 0.5 },

  // Footer
  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 13, color: GREY, fontFamily: 'DM Sans' },
  footerLink: { fontSize: 13, fontWeight: '700', color: CORAL, fontFamily: 'DM Sans' },
});

export default Register;