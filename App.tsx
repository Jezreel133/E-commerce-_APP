import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, SafeAreaView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

// Context and Themes
import { AuthProvider, useAuth } from './src/features/auth/AuthContext';
import { AppColors } from './src/core/theme';

// Auth Screens
import { OnboardingScreen } from './src/features/auth/OnboardingScreen';
import { LoginScreen } from './src/features/auth/LoginScreen';
import { SignupScreen } from './src/features/auth/SignupScreen';

// User Storefront Screens
import { HomeScreen } from './src/features/user/HomeScreen';
import { ProductDetailScreen } from './src/features/user/ProductDetailScreen';
import { CartScreen } from './src/features/user/CartScreen';
import { ProfileScreen } from './src/features/user/ProfileScreen';
import { ImagePlacementScreen } from './src/features/user/ImagePlacementScreen';

// Admin Screens
import { AdminDashboardScreen } from './src/features/admin/AdminDashboardScreen';
import { AdminInventoryScreen } from './src/features/admin/AdminInventoryScreen';
import { AddEditFurnitureScreen } from './src/features/admin/AddEditFurnitureScreen';
import { AdminProfileScreen } from './src/features/admin/AdminProfileScreen';

// Type definitions for our routing state
type ScreenState = 
  | 'onboarding'
  | 'login'
  | 'signup'
  | 'user_home'
  | 'user_product_detail'
  | 'user_cart'
  | 'user_profile'
  | 'user_placement'
  | 'admin_dashboard'
  | 'admin_inventory'
  | 'admin_add_product'
  | 'admin_edit_product'
  | 'admin_profile';

function AppContent() {
  const { user, profile, isLoading, logout } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('login');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [onboardingLoaded, setOnboardingLoaded] = useState(false);
  const [adminAddProductSource, setAdminAddProductSource] = useState<'dashboard' | 'inventory'>('inventory');

  // Check onboarding status
  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const seen = await AsyncStorage.getItem('seen_onboarding');
        if (seen === 'true') {
          // Proceed to login if not authenticated, otherwise profile role routing handles it
          setCurrentScreen(user ? (profile?.role === 'admin' ? 'admin_dashboard' : 'user_home') : 'login');
        } else {
          setCurrentScreen('onboarding');
        }
      } catch (err) {
        console.error('Failed to read onboarding state:', err);
      } finally {
        setOnboardingLoaded(true);
      }
    };

    if (!isLoading) {
      checkOnboarding();
    }
  }, [isLoading, user, profile]);

  // Route automatically based on user session changes
  useEffect(() => {
    if (user && profile) {
      // Only force redirect to home/dashboard if currently on an auth screen
      if (currentScreen === 'login' || currentScreen === 'signup' || currentScreen === 'onboarding') {
        if (profile.role === 'admin') {
          setCurrentScreen('admin_dashboard');
        } else {
          setCurrentScreen('user_home');
        }
      }
    } else if (!isLoading && onboardingLoaded && currentScreen !== 'onboarding' && currentScreen !== 'signup') {
      setCurrentScreen('login');
    }
  }, [user, profile, isLoading, onboardingLoaded, currentScreen]);

  if (isLoading || !onboardingLoaded) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={AppColors.primary} />
      </View>
    );
  }

  // --- Router Render Core ---
  switch (currentScreen) {
    // 1. Onboarding
    case 'onboarding':
      return (
        <OnboardingScreen 
          onFinish={() => setCurrentScreen('login')} 
        />
      );

    // 2. Authentication
    case 'login':
      return (
        <LoginScreen
          onLoginSuccess={(role) => {
            setCurrentScreen(role === 'admin' ? 'admin_dashboard' : 'user_home');
          }}
          onNavigateToSignup={() => setCurrentScreen('signup')}
        />
      );
    case 'signup':
      return (
        <SignupScreen
          onNavigateToLogin={() => setCurrentScreen('login')}
          onSignupSuccess={() => setCurrentScreen('login')}
        />
      );

    // 3. User Storefront View Stack
    case 'user_home':
      return (
        <HomeScreen
          onNavigateToProduct={(id) => {
            setSelectedProductId(id);
            setCurrentScreen('user_product_detail');
          }}
          onNavigateToCart={() => setCurrentScreen('user_cart')}
          onNavigateToProfile={() => setCurrentScreen('user_profile')}
          onNavigateToPlacement={() => setCurrentScreen('user_placement')}
        />
      );
    case 'user_product_detail':
      return (
        <ProductDetailScreen
          productId={selectedProductId || ''}
          onNavigateBack={() => setCurrentScreen('user_home')}
          onNavigateToCart={() => setCurrentScreen('user_cart')}
        />
      );
    case 'user_cart':
      return (
        <CartScreen
          onNavigateBack={() => setCurrentScreen('user_home')}
          onNavigateToHome={() => setCurrentScreen('user_home')}
        />
      );
    case 'user_profile':
      return (
        <ProfileScreen
          onNavigateBack={() => setCurrentScreen('user_home')}
        />
      );
    case 'user_placement':
      return (
        <ImagePlacementScreen
          onNavigateBack={() => setCurrentScreen('user_home')}
        />
      );

    // 4. Admin Dashboard Stack
    case 'admin_dashboard':
      return (
        <AdminDashboardScreen
          onNavigateToInventory={() => setCurrentScreen('admin_inventory')}
          onNavigateToAddProduct={() => {
            setAdminAddProductSource('dashboard');
            setCurrentScreen('admin_add_product');
          }}
          onNavigateToProfile={() => setCurrentScreen('admin_profile')}
        />
      );
    case 'admin_inventory':
      return (
        <AdminInventoryScreen
          onNavigateBack={() => setCurrentScreen('admin_dashboard')}
          onNavigateToEditProduct={(id) => {
            setSelectedProductId(id);
            setCurrentScreen('admin_edit_product');
          }}
          onNavigateToAddProduct={() => {
            setAdminAddProductSource('inventory');
            setCurrentScreen('admin_add_product');
          }}
        />
      );
    case 'admin_add_product':
      return (
        <AddEditFurnitureScreen
          productId={null}
          onNavigateBack={() => {
            if (adminAddProductSource === 'dashboard') {
              setCurrentScreen('admin_dashboard');
            } else {
              setCurrentScreen('admin_inventory');
            }
          }}
          onSaveSuccess={() => setCurrentScreen('admin_inventory')}
        />
      );
    case 'admin_edit_product':
      return (
        <AddEditFurnitureScreen
          productId={selectedProductId}
          onNavigateBack={() => setCurrentScreen('admin_inventory')}
          onSaveSuccess={() => setCurrentScreen('admin_inventory')}
        />
      );
    case 'admin_profile':
      return (
        <AdminProfileScreen
          onNavigateBack={() => setCurrentScreen('admin_dashboard')}
        />
      );

    default:
      return (
        <LoginScreen
          onLoginSuccess={(role) => {
            setCurrentScreen(role === 'admin' ? 'admin_dashboard' : 'user_home');
          }}
          onNavigateToSignup={() => setCurrentScreen('signup')}
        />
      );
  }
}

export default function App() {
  return (
    <AuthProvider>
      <View style={styles.appContainer}>
        <AppContent />
        <StatusBar style="auto" />
      </View>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
