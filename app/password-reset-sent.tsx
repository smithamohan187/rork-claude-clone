import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, Eye, EyeOff, MailCheck } from 'lucide-react-native';
import { useResetPassword } from '@/hooks/useResetPassword';

const ACCENT = '#1A5C35';
const ACCENT_LIGHT = '#E8F5EE';
const BG = '#FAFAFA';
const SURFACE = '#FFFFFF';
const BORDER = '#E8ECF0';
const TEXT_PRIMARY = '#1B1B2F';
const TEXT_SECONDARY = '#6B7280';
const TEXT_TERTIARY = '#A0A7B5';
const ERROR_COLOR = '#EF4444';

// Second step of "Forgot Password": enter the emailed code and choose a new password.
export default function PasswordResetSentScreen() {
  const {
    email,
    code, onCodeChange, codeError,
    password, onPasswordChange, passwordError,
    confirmPassword, onConfirmChange, confirmError,
    showPassword, toggleShowPassword,
    saving, handleSubmit,
    resending, secondsLeft, handleResend,
    error, notice, done,
    goToSignIn,
  } = useResetPassword();

  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 6 }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  const canResend = secondsLeft <= 0 && !resending;
  const Icon = done ? CheckCircle2 : MailCheck;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']} testID="password-reset-sent-screen">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[styles.iconBadge, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
          >
            <View style={styles.iconInner}>
              <Icon size={40} color={ACCENT} />
            </View>
          </Animated.View>

          <Animated.View style={[styles.form, { opacity: fadeAnim }]}>
            {done ? (
              <>
                <Text style={styles.heading}>Password Updated</Text>
                <Text style={styles.subtext}>
                  You can now log in with your new password. You&apos;ve been signed out on all devices.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.heading}>Check Your Email</Text>
                <Text style={styles.subtext}>
                  If an account exists for{' '}
                  <Text style={styles.emailHighlight}>{email || 'your email'}</Text>, we&apos;ve sent
                  it a 6-digit code. The code expires in 10 minutes.
                </Text>

                <Text style={styles.inputLabel}>6-digit code</Text>
                <View style={[styles.inputWrap, !!codeError && styles.inputWrapError]}>
                  <TextInput
                    style={[styles.input, styles.codeInput]}
                    placeholder="000000"
                    placeholderTextColor={TEXT_TERTIARY}
                    value={code}
                    onChangeText={onCodeChange}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    maxLength={6}
                    testID="reset-code-input"
                  />
                </View>
                {!!codeError && <Text style={styles.errorText}>{codeError}</Text>}

                <Text style={styles.inputLabel}>New password</Text>
                <View style={[styles.inputWrap, !!passwordError && styles.inputWrapError]}>
                  <TextInput
                    style={styles.input}
                    placeholder="Create a new password"
                    placeholderTextColor={TEXT_TERTIARY}
                    value={password}
                    onChangeText={onPasswordChange}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="newPassword"
                    testID="reset-password-input"
                  />
                  <TouchableOpacity
                    onPress={toggleShowPassword}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    testID="reset-password-toggle"
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={TEXT_TERTIARY} />
                    ) : (
                      <Eye size={18} color={TEXT_TERTIARY} />
                    )}
                  </TouchableOpacity>
                </View>
                {!!passwordError && <Text style={styles.errorText}>{passwordError}</Text>}

                <Text style={styles.inputLabel}>Confirm new password</Text>
                <View style={[styles.inputWrap, !!confirmError && styles.inputWrapError]}>
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter the new password"
                    placeholderTextColor={TEXT_TERTIARY}
                    value={confirmPassword}
                    onChangeText={onConfirmChange}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onSubmitEditing={handleSubmit}
                    testID="reset-confirm-input"
                  />
                </View>
                {!!confirmError && <Text style={styles.errorText}>{confirmError}</Text>}

                {!!error && <Text style={styles.formError}>{error}</Text>}
                {!!notice && <Text style={styles.notice}>{notice}</Text>}

                <TouchableOpacity
                  style={[styles.primaryBtn, saving && styles.primaryBtnDisabled]}
                  onPress={handleSubmit}
                  activeOpacity={0.85}
                  disabled={saving}
                  testID="reset-password-btn"
                >
                  {saving ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Reset Password</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryBtn, !canResend && styles.secondaryBtnDisabled]}
                  onPress={handleResend}
                  activeOpacity={0.85}
                  disabled={!canResend}
                  testID="resend-email-btn"
                >
                  {resending ? (
                    <ActivityIndicator color={ACCENT} size="small" />
                  ) : (
                    <Text style={[styles.secondaryBtnText, !canResend && styles.secondaryBtnTextDisabled]}>
                      {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend Code'}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              style={done ? styles.primaryBtn : styles.backLink}
              onPress={goToSignIn}
              activeOpacity={0.7}
              testID="back-to-login-btn"
            >
              <Text style={done ? styles.primaryBtnText : styles.backLinkText}>Back to Login</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  form: { width: '100%', maxWidth: 400 },
  iconBadge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 4,
  },
  iconInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: ACCENT_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: TEXT_PRIMARY,
    letterSpacing: -0.6,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 15,
    fontWeight: '400' as const,
    color: TEXT_SECONDARY,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 12,
  },
  emailHighlight: {
    fontWeight: '700' as const,
    color: TEXT_PRIMARY,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: TEXT_PRIMARY,
    marginTop: 14,
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BORDER,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  inputWrapError: { borderColor: ERROR_COLOR },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: TEXT_PRIMARY,
    height: '100%',
  },
  codeInput: { fontSize: 20, letterSpacing: 6, textAlign: 'center' },
  errorText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: ERROR_COLOR,
    marginTop: 6,
    paddingLeft: 4,
  },
  formError: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: ERROR_COLOR,
    textAlign: 'center',
    marginTop: 14,
  },
  notice: { fontSize: 13, color: ACCENT, textAlign: 'center', marginTop: 14 },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 20,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { fontSize: 16, fontWeight: '700' as const, color: '#FFF' },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: ACCENT,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 12,
    backgroundColor: SURFACE,
  },
  secondaryBtnDisabled: {
    borderColor: BORDER,
    backgroundColor: '#F5F5F7',
  },
  secondaryBtnText: { fontSize: 15, fontWeight: '700' as const, color: ACCENT },
  secondaryBtnTextDisabled: { color: TEXT_SECONDARY },
  backLink: { alignItems: 'center', paddingVertical: 18, marginTop: 4 },
  backLinkText: { fontSize: 15, fontWeight: '700' as const, color: ACCENT },
});
