import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, Image, FlatList, Dimensions, TouchableOpacity, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppColors, AppTypography } from '../../core/theme';

const { width, height } = Dimensions.get('window');

const ONBOARDING_DATA = [
  {
    id: '1',
    title: 'Premium Furniture',
    description: 'Discover catalog of high-end furniture items curated for modern living setups.',
    image: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800',
  },
  {
    id: '2',
    title: 'Interactive Placement',
    description: 'Preview furniture items directly in your room layout with our placement interface.',
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
  },
  {
    id: '3',
    title: 'Seamless Checkout',
    description: 'Add products to your cart and make purchases securely within a few taps.',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800',
  },
];

interface OnboardingScreenProps {
  onFinish: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onFinish }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleSkipOrFinish = async () => {
    try {
      await AsyncStorage.setItem('seen_onboarding', 'true');
      onFinish();
    } catch (err) {
      console.error('AsyncStorage Error:', err);
    }
  };

  const handleNext = () => {
    if (currentIndex < ONBOARDING_DATA.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      handleSkipOrFinish();
    }
  };

  const onMomentumScrollEnd = (e: any) => {
    const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentIndex(newIndex);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkipOrFinish}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={ONBOARDING_DATA}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Image source={{ uri: item.image }} style={styles.image} />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dotsContainer}>
          {ONBOARDING_DATA.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                currentIndex === index ? styles.activeDot : null,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {currentIndex === ONBOARDING_DATA.length - 1 ? 'GET STARTED' : 'NEXT'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 50,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  skipText: {
    fontSize: AppTypography.sizes.md,
    fontFamily: AppTypography.fontFamily,
    color: AppColors.textLightSecondary,
  },
  slide: {
    width,
    alignItems: 'center',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  image: {
    width: width - 48,
    height: height * 0.4,
    borderRadius: 16,
    marginBottom: 32,
    resizeMode: 'cover',
  },
  title: {
    fontSize: AppTypography.sizes.xl,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: AppTypography.sizes.md,
    color: AppColors.textLightSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.borderLight,
    marginHorizontal: 4,
  },
  activeDot: {
    width: 24,
    backgroundColor: AppColors.primary,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 1,
  },
});
