import { useState, useEffect } from 'react';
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
import CustomButton from '../../components/CustomButton';
import CustomTextInput from '../../components/CustomTextInput';
import { ROUTES } from '../../utils';
import { userLogin, resetLogin } from '../../app/reducers/auth';

// ─── Palette (matching reference) ────────────────────────────────
const CORAL       = '#2f4256';   // coral/salmon top section
const CORAL_LIGHT = '#F69585';   // lighter coral for decorations
const CORAL_DARK  = '#E86B54';   // darker coral for button
const WHITE       = '#f5c2c2';
const OFF_WHITE   = '#FAFAFA';   // page background (bottom)
const GREY        = '#9AA0A6';   // muted text
const DARK        = '#2D2D2D';   // headings
const INPUT_LINE  = '#E0E0E0';   // input underline
const PLACEHOLDER = '#BDBDBD';   // placeholder

const Login = () => {
  const [username, setUsername]         = useState('');
  const [password, setPassword]         = useState('');
  const [userFocused, setUserFocused]   = useState(false);
  const [passFocused, setPassFocused]   = useState(false);
  const [rememberMe, setRememberMe]     = useState(false);

  // Fade-in animations
  const [fadeAnim]  = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(30));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 820, delay: 120, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 820, delay: 120, useNativeDriver: true }),
    ]).start();
  }, []);

  const navigation = useNavigation();
  const dispatch   = useDispatch();
  const {
    isLoading    = false,
    isError      = false,
    errorMessage = null,
    isLoggedIn   = false,
  } = useSelector(state => state.auth || {});

  useEffect(() => {
    dispatch(resetLogin());
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      Alert.alert('Welcome back!', 'You\'re now signed in.');
      dispatch(resetLogin());
      navigation.reset({ index: 0, routes: [{ name: ROUTES.HOME }] });
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isError && errorMessage) Alert.alert('Sign In Failed', errorMessage);
  }, [isError, errorMessage]);

  const handleLogin = () => {
    if (!username || !password) {
      Alert.alert('Oops!', 'Please fill in your username and password.');
      return;
    }
    dispatch(userLogin({ username, password }));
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
        {/* ── Coral Top Section ── */}
        <View style={s.topSection}>
          {/* Decorative circles like the reference */}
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
          <Text style={s.heading}>Sign in</Text>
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
                placeholder="Enter your password"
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
          </View>

          {/* ── Remember Me + Forgot ── */}
          <View style={s.rememberRow}>
            <TouchableOpacity
              style={s.rememberLeft}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <View style={[s.checkbox, rememberMe && s.checkboxChecked]}>
                {rememberMe && <Text style={s.checkmark}>✓</Text>}
              </View>
              <Text style={s.rememberText}>Remember Me</Text>
            </TouchableOpacity>
            <TouchableOpacity>
              <Text style={s.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* ── Login Button ── */}
          <TouchableOpacity
            style={[s.ctaBtn, isLoading && s.ctaBtnDisabled]}
            activeOpacity={0.82}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={WHITE} />
            ) : (
              <Text style={s.ctaBtnText}>Login</Text>
            )}
          </TouchableOpacity>

          {/* ── Register Footer ── */}
          <View style={s.footerRow}>
            <Text style={s.footerText}>Don't have an Account ? </Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.REGISTER)}>
              <Text style={s.footerLink}>Sign up</Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: OFF_WHITE,
  },
  scroll: {
    flexGrow: 1,
  },

  // ── Coral Top ──
  topSection: {
    backgroundColor: CORAL,
    height: 260,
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
  },
  // Decorative circles (topography lines effect)
  deco1: {
    position: 'absolute',
    width: 200, height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    top: -60, left: -60,
  },
  deco2: {
    position: 'absolute',
    width: 160, height: 160,
    borderRadius: 80,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    top: 10, right: -40,
  },
  deco3: {
    position: 'absolute',
    width: 120, height: 120,
    borderRadius: 60,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.10)',
    bottom: 20, left: 20,
  },
  deco4: {
    position: 'absolute',
    width: 80, height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.10)',
    bottom: -10, right: 60,
  },

  // ── Wave ──
  waveWrap: {
    backgroundColor: CORAL,
    height: 50,
    position: 'relative',
  },
  waveBump: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 50,
    backgroundColor: OFF_WHITE,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },

  // ── Bottom Section ──
  bottomSection: {
    backgroundColor: OFF_WHITE,
    paddingHorizontal: 28,
    paddingBottom: 40,
    flex: 1,
  },

  // Heading
  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: DARK,
    fontFamily: 'DM Sans',
    marginBottom: 6,
    marginTop: 8,
  },
  headingUnderline: {
    width: 40,
    height: 2,
    backgroundColor: CORAL,
    borderRadius: 2,
    marginBottom: 28,
  },

  // Fields
  fieldWrap: { marginBottom: 20 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK,
    fontFamily: 'DM Sans',
    marginBottom: 8,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: INPUT_LINE,
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  inputShellFocused: {
    borderBottomColor: CORAL,
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 10,
    opacity: 0.5,
  },
  inputInner: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    minHeight: 36,
  },
  inputText: {
    fontSize: 15,
    color: DARK,
    fontFamily: 'DM Sans',
    paddingVertical: 4,
  },

  // Remember + Forgot row
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 16, height: 16,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: CORAL,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: CORAL,
  },
  checkmark: {
    color: WHITE,
    fontSize: 10,
    fontWeight: '900',
  },
  rememberText: {
    fontSize: 13,
    color: CORAL,
    fontFamily: 'DM Sans',
    fontWeight: '600',
  },
  forgotText: {
    fontSize: 13,
    color: CORAL,
    fontFamily: 'DM Sans',
    fontWeight: '600',
  },

  // Button
  ctaBtn: {
    backgroundColor: CORAL,
    borderRadius: 30,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: CORAL_DARK,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaBtnDisabled: { opacity: 0.68 },
  ctaBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: WHITE,
    fontFamily: 'DM Sans',
    letterSpacing: 0.5,
  },

  // Footer
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: GREY,
    fontFamily: 'DM Sans',
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: CORAL,
    fontFamily: 'DM Sans',
  },
});

export default Login;