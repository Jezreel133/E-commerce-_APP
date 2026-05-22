import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { supabase } from '../../core/supabase';
import { useAuth } from './AuthContext';
import { Validators } from '../../core/utils/validators';
import { AppColors, AppTypography } from '../../core/theme';

interface LoginScreenProps {
  onLoginSuccess: (role: 'user' | 'admin') => void;
  onNavigateToSignup: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onNavigateToSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hidePassword, setHidePassword] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { fetchProfile } = useAuth();
  const isWeb = Platform.OS === 'web';

  const handleLogin = async () => {
    setErrorMsg(null);
    const sanitizedEmail = Validators.sanitizeInput(email);
    const sanitizedPassword = Validators.sanitizeInput(password);

    if (!sanitizedEmail || !sanitizedPassword) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    if (!Validators.validateEmail(sanitizedEmail)) {
      setErrorMsg('Invalid email format.');
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: sanitizedEmail,
        password: sanitizedPassword,
      });

      if (error) throw error;

      if (data.user) {
        // Fetch user profile to read role
        const profile = await fetchProfile(data.user.id);
        if (profile) {
          if (isWeb && profile.role !== 'admin') {
            // Block normal users on web admin portal
            await supabase.auth.signOut();
            setErrorMsg('Access denied. Only administrators are allowed to access this portal.');
            setIsLoading(false);
            return;
          }
          onLoginSuccess(profile.role);
        } else {
          setErrorMsg('User profile not found.');
          await supabase.auth.signOut();
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.logoContainer}>
              <View style={styles.logoSquare}>
                <Text style={styles.logoText}>COZI</Text>
              </View>
              <Text style={styles.tagline}>{isWeb ? 'ADMIN PORTAL' : 'FURNITURE COLLECTION'}</Text>
            </View>

            <Text style={styles.headerTitle}>Login to your account</Text>

            {errorMsg && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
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
                  placeholder="Enter your password"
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
            </View>

            <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>LOG IN</Text>
              )}
            </TouchableOpacity>

            {/* Remove / Hide Signup Button entirely on Web */}
            {!isWeb && (
              <View style={styles.signupContainer}>
                <Text style={styles.signupLabel}>Don't have an account? </Text>
                <TouchableOpacity onPress={onNavigateToSignup}>
                  <Text style={styles.signupText}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            )}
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoSquare: {
    width: 70,
    height: 70,
    backgroundColor: AppColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: AppColors.primary ? '900' : 'bold',
    letterSpacing: 1.5,
  },
  tagline: {
    marginTop: 12,
    fontSize: AppTypography.sizes.xs,
    fontWeight: AppTypography.weights.bold,
    letterSpacing: 2,
    color: AppColors.textLight,
  },
  headerTitle: {
    fontSize: AppTypography.sizes.lg,
    fontWeight: AppTypography.weights.semibold,
    color: AppColors.textLight,
    marginBottom: 24,
    textAlign: 'center',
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
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: AppTypography.weights.bold,
    letterSpacing: 1,
    color: AppColors.textLightSecondary,
    marginBottom: 8,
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
  loginButton: {
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 1,
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  signupLabel: {
    color: AppColors.textLightSecondary,
    fontSize: AppTypography.sizes.sm,
  },
  signupText: {
    color: AppColors.primary,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
  },
});
