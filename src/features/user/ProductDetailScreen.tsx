import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { showAlert } from '../../core/utils/alert';

interface ProductDetailScreenProps {
  productId: string;
  onNavigateBack: () => void;
  onNavigateToCart: () => void;
}

interface FurnitureItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category_id: string;
  image_url: string;
  colors: string[];
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  productId,
  onNavigateBack,
  onNavigateToCart,
}) => {
  const [item, setItem] = useState<FurnitureItem | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  const fetchProductDetails = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('furniture_items')
        .select('*')
        .eq('id', productId)
        .single();

      if (error) throw error;
      setItem(data);
      if (data && data.colors && data.colors.length > 0) {
        setSelectedColor(data.colors[0]);
      }
    } catch (err) {
      console.error('Error fetching product details:', err);
      showAlert('Error', 'Failed to load product details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCart = async (silent: boolean = false): Promise<boolean> => {
    if (!user) {
      showAlert('Authentication required', 'Please sign in to add items to your cart.');
      return false;
    }
    if (!item) return false;
    if (!selectedColor) {
      showAlert('Selection required', 'Please select a color before adding to cart.');
      return false;
    }

    setIsAdding(true);
    try {
      // 1. Check if the item already exists in the cart with the same color
      const { data: existingCart, error: fetchError } = await supabase
        .from('cart')
        .select('*')
        .eq('user_id', user.id)
        .eq('furniture_id', item.id)
        .eq('color', selectedColor);

      if (fetchError) throw fetchError;

      if (existingCart && existingCart.length > 0) {
        // 2. Update existing quantity
        const newQty = existingCart[0].quantity + quantity;
        const { error: updateError } = await supabase
          .from('cart')
          .update({ quantity: newQty })
          .eq('id', existingCart[0].id);

        if (updateError) throw updateError;
      } else {
        // 3. Insert new item
        const { error: insertError } = await supabase
          .from('cart')
          .insert({
            user_id: user.id,
            furniture_id: item.id,
            quantity: quantity,
            color: selectedColor,
          });

        if (insertError) throw insertError;
      }

      if (!silent) {
        showAlert('Success', `${item.name} (${selectedColor}) has been added to your cart.`);
      }
      return true;
    } catch (err: any) {
      console.error('Error adding to cart:', err);
      showAlert('Error', err.message || 'Failed to add item to cart.');
      return false;
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    const success = await handleAddToCart(true);
    if (success) {
      onNavigateToCart();
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={AppColors.primary} />
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <Text style={styles.errorText}>Product not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onNavigateBack}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtnHeader} onPress={onNavigateBack}>
          <View style={styles.backChevron} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{item.name}</Text>
        <TouchableOpacity style={styles.cartBtnHeader} onPress={onNavigateToCart}>
          <Text style={styles.cartEmoji}>🛒</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Main image */}
        <Image source={{ uri: item.image_url || 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800' }} style={styles.productImage} />

        <View style={styles.infoCard}>
          {/* Title & Price */}
          <View style={styles.titlePriceRow}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.price}>${Number(item.price).toFixed(2)}</Text>
          </View>

          {/* Description */}
          <Text style={styles.sectionHeader}>Description</Text>
          <Text style={styles.description}>{item.description || 'No description available for this premium piece.'}</Text>

          {/* Color options */}
          {item.colors && item.colors.length > 0 && (
            <View style={styles.optionsSection}>
              <Text style={styles.sectionHeader}>Select Color</Text>
              <View style={styles.colorsContainer}>
                {item.colors.map((color, i) => {
                  const isSelected = selectedColor === color;
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[
                        styles.colorBorder,
                        isSelected && { borderColor: AppColors.primary, borderWidth: 2 },
                      ]}
                      onPress={() => setSelectedColor(color)}
                    >
                      <View style={[styles.colorOptionCircle, { backgroundColor: color }]} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Quantity Selector */}
          <View style={styles.quantitySection}>
            <Text style={styles.sectionHeader}>Quantity</Text>
            <View style={styles.quantityWrapper}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Text style={styles.qtyBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View style={styles.actionsBar}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.cartActionBtn]}
          onPress={() => handleAddToCart(false)}
          disabled={isAdding}
        >
          {isAdding ? (
            <ActivityIndicator color={AppColors.primary} />
          ) : (
            <Text style={styles.cartActionBtnText}>ADD TO CART</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.buyActionBtn]}
          onPress={handleBuyNow}
          disabled={isAdding}
        >
          <Text style={styles.buyActionBtnText}>BUY NOW</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.bgLight,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: AppTypography.sizes.md,
    color: AppColors.textLightSecondary,
    marginBottom: 16,
  },
  backBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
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
    flex: 1,
    textAlign: 'center',
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.semibold,
    marginHorizontal: 12,
    color: AppColors.textLight,
  },
  cartBtnHeader: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.bgLight,
  },
  cartEmoji: {
    fontSize: 16,
  },
  scrollContainer: {
    paddingBottom: 100,
  },
  productImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
    backgroundColor: '#F0F0F2',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    padding: 24,
    ...AppStyles.shadow,
  },
  titlePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  name: {
    fontSize: AppTypography.sizes.xl,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    flex: 0.7,
  },
  price: {
    fontSize: AppTypography.sizes.xl,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
    flex: 0.3,
    textAlign: 'right',
  },
  sectionHeader: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  description: {
    fontSize: AppTypography.sizes.md,
    color: AppColors.textLightSecondary,
    lineHeight: 22,
    marginBottom: 20,
  },
  optionsSection: {
    marginBottom: 20,
  },
  colorsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  colorBorder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  colorOptionCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#CCCCCC',
  },
  quantitySection: {
    marginBottom: 10,
  },
  quantityWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: AppColors.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AppColors.borderLight,
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: AppColors.textLight,
  },
  qtyText: {
    marginHorizontal: 16,
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
  },
  actionsBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: AppColors.borderLight,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    ...AppStyles.shadow,
  },
  actionBtn: {
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 0.48,
  },
  cartActionBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: AppColors.primary,
  },
  cartActionBtnText: {
    color: AppColors.primary,
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
    letterSpacing: 0.5,
  },
  buyActionBtn: {
    backgroundColor: AppColors.primary,
  },
  buyActionBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
    letterSpacing: 0.5,
  },
});
