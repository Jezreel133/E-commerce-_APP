import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { supabase } from '../../core/supabase';
import { Validators } from '../../core/utils/validators';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';

interface SignupScreenProps {
  onNavigateToLogin: () => void;
  onSignupSuccess: () => void;
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ onNavigateToLogin, onSignupSuccess }) => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hidePassword, setHidePassword] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const passwordValidation = Validators.validatePassword(password);

  const handleSignup = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const sEmail = Validators.sanitizeInput(email);
    const sUsername = Validators.sanitizeInput(username);
    const sFullName = Validators.sanitizeInput(fullName);
    const sPassword = Validators.sanitizeInput(password);
    const sConfirmPassword = Validators.sanitizeInput(confirmPassword);

    if (!sEmail || !sUsername || !sFullName || !sPassword || !sConfirmPassword) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    if (!Validators.validateEmail(sEmail)) {
      setErrorMsg('Invalid email format.');
      return;
    }

    if (sUsername.length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }

    const passCheck = Validators.validatePassword(sPassword);
    if (!passCheck.isValid) {
      setErrorMsg(passCheck.message);
      return;
    }

    if (sPassword !== sConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: sEmail,
        password: sPassword,
        options: {
          data: {
            username: sUsername,
            full_name: sFullName,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        setSuccessMsg('Registration successful! Please check your email to confirm your account (or log in directly if confirmation is disabled).');
        setTimeout(() => {
          onSignupSuccess();
        }, 3000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.headerContainer}>
              <Text style={styles.headerTitle}>Create New Account</Text>
              <Text style={styles.headerSubtitle}>Join Cozi Furniture Store</Text>
            </View>

            {errorMsg && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {successMsg && (
              <View style={styles.successContainer}>
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="John Doe"
                placeholderTextColor={AppColors.textLightSecondary}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>USERNAME</Text>
              <TextInput
                style={styles.input}
                placeholder="johndoe"
                placeholderTextColor={AppColors.textLightSecondary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                style={styles.input}
                placeholder="john@example.com"
                placeholderTextColor={AppColors.textLightSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="At least 8 characters"
                  placeholderTextColor={AppColors.textLightSecondary}
                  secureTextEntry={hidePassword}
                  value={password}
                  onChangeText={setPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity style={styles.hideButton} onPress={() => setHidePassword(!hidePassword)}>
                  <Text style={styles.hideButtonText}>{hidePassword ? 'SHOW' : 'HIDE'}</Text>
                </TouchableOpacity>
              </View>
              {password.length > 0 && (
                <Text style={[styles.strengthText, passwordValidation.isValid ? styles.strengthSuccess : styles.strengthError]}>
                  {passwordValidation.message}
                </Text>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>CONFIRM PASSWORD</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter password"
                placeholderTextColor={AppColors.textLightSecondary}
                secureTextEntry={hidePassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity style={styles.signupButton} onPress={handleSignup} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.signupButtonText}>SIGN UP</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginLabel}>Already have an account? </Text>
              <TouchableOpacity onPress={onNavigateToLogin}>
                <Text style={styles.loginText}>Log In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.bgLight,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    ...AppStyles.shadow,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: AppTypography.sizes.xl,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: AppTypography.sizes.sm,
    color: AppColors.textLightSecondary,
  },
  errorContainer: {
    backgroundColor: '#FFF0F0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFAAAA',
  },
  errorText: {
    color: AppColors.error,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.medium,
  },
  successContainer: {
    backgroundColor: '#F0FFF4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#AAFFAA',
  },
  successText: {
    color: AppColors.success,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.medium,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: AppTypography.weights.bold,
    letterSpacing: 1,
    color: AppColors.textLightSecondary,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    borderRadius: 8,
    paddingHorizontal: 16,
    color: AppColors.textLight,
    fontSize: AppTypography.sizes.md,
    backgroundColor: '#FDFDFD',
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 60,
  },
  hideButton: {
    position: 'absolute',
    right: 16,
  },
  hideButtonText: {
    fontSize: 11,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
  },
  strengthText: {
    fontSize: 11,
    marginTop: 4,
  },
  strengthError: {
    color: AppColors.error,
  },
  strengthSuccess: {
    color: AppColors.success,
  },
  signupButton: {
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  signupButtonText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 1,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  loginLabel: {
    color: AppColors.textLightSecondary,
    fontSize: AppTypography.sizes.sm,
  },
  loginText: {
    color: AppColors.primary,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
  },
});
