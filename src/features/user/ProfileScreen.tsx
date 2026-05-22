import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { Validators } from '../../core/utils/validators';
import { showAlert } from '../../core/utils/alert';

interface ProfileScreenProps {
  onNavigateBack: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigateBack }) => {
  const { user, profile, fetchProfile } = useAuth();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || '');
      setFullName(profile.full_name || '');
      setAvatarUrl(profile.avatar_url || '');
      setMobileNumber(profile.mobile_number || '');
      setAddress(profile.address || '');
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;

    const sUsername = Validators.sanitizeInput(username);
    const sFullName = Validators.sanitizeInput(fullName);
    const sAvatarUrl = Validators.sanitizeInput(avatarUrl);
    const sMobileNumber = Validators.sanitizeInput(mobileNumber);
    const sAddress = Validators.sanitizeInput(address);

    if (!sUsername || !sFullName) {
      showAlert('Validation Error', 'Username and Full Name are required.');
      return;
    }

    if (sUsername.length < 3) {
      showAlert('Validation Error', 'Username must be at least 3 characters.');
      return;
    }

    if (sMobileNumber && !Validators.validatePhone(sMobileNumber)) {
      showAlert('Validation Error', 'Invalid phone number format. Please enter a valid mobile number.');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          username: sUsername,
          full_name: sFullName,
          avatar_url: sAvatarUrl,
          mobile_number: sMobileNumber,
          address: sAddress,
        })
        .eq('id', user.id);

      if (error) throw error;

      // Re-fetch profile to update context
      await fetchProfile(user.id);
      showAlert('Success', 'Profile updated successfully.');
    } catch (err: any) {
      console.error('Error updating profile:', err);
      showAlert('Update Failed', err.message || 'An error occurred while saving your profile.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtnHeader} onPress={onNavigateBack}>
          <View style={styles.backChevron} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 36 }} /> {/* Balance space */}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.avatarCard}>
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
              </Text>
            </View>
            <Text style={styles.emailText}>{user?.email}</Text>
            <Text style={styles.roleText}>{profile?.role === 'admin' ? 'Administrator' : 'Customer Account'}</Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor={AppColors.textLightSecondary}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>USERNAME</Text>
              <TextInput
                style={styles.input}
                placeholder="username"
                placeholderTextColor={AppColors.textLightSecondary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>AVATAR IMAGE URL</Text>
              <TextInput
                style={styles.input}
                placeholder="https://example.com/avatar.jpg"
                placeholderTextColor={AppColors.textLightSecondary}
                value={avatarUrl}
                onChangeText={setAvatarUrl}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
              <TextInput
                style={styles.input}
                placeholder="+1234567890"
                placeholderTextColor={AppColors.textLightSecondary}
                value={mobileNumber}
                onChangeText={setMobileNumber}
                keyboardType="phone-pad"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>SHIPPING ADDRESS</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter shipping address"
                placeholderTextColor={AppColors.textLightSecondary}
                value={address}
                onChangeText={setAddress}
                multiline
                numberOfLines={3}
              />
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>SAVE PROFILE</Text>
              )}
            </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  backBtnHeader: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.bgLight,
  },
  backChevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: AppColors.textLight,
    transform: [{ rotate: '45deg' }],
    marginLeft: 3,
  },
  headerTitle: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.semibold,
    color: AppColors.textLight,
  },
  scrollContainer: {
    padding: 24,
  },
  avatarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: AppColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },
  emailText: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.semibold,
    color: AppColors.textLight,
  },
  roleText: {
    fontSize: AppTypography.sizes.xs,
    color: AppColors.textLightSecondary,
    marginTop: 4,
    textTransform: 'uppercase',
    fontWeight: AppTypography.weights.bold,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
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
  textArea: {
    height: 80,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  saveBtn: {
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 0.5,
  },
});
