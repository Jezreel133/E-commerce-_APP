import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { showAlert } from '../../core/utils/alert';

interface CartScreenProps {
  onNavigateBack: () => void;
  onNavigateToHome: () => void;
}

interface CartItem {
  id: string;
  user_id: string;
  furniture_id: string;
  quantity: number;
  color: string;
  created_at: string;
  furniture_items: {
    name: string;
    price: number;
    image_url: string;
  } | null;
}

export const CartScreen: React.FC<CartScreenProps> = ({ onNavigateBack, onNavigateToHome }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    fetchCartItems();
  }, [user]);

  const fetchCartItems = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('cart')
        .select(`
          id,
          user_id,
          furniture_id,
          quantity,
          color,
          created_at,
          furniture_items (
            name,
            price,
            image_url
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCartItems((data as any) || []);
    } catch (err: any) {
      console.error('Error fetching cart items:', err);
      showAlert('Error', 'Failed to retrieve your shopping cart.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (cartItemId: string, currentQty: number, change: number) => {
    const newQty = currentQty + change;
    if (newQty <= 0) {
      handleRemoveItem(cartItemId);
      return;
    }

    try {
      const { error } = await supabase
        .from('cart')
        .update({ quantity: newQty })
        .eq('id', cartItemId);

      if (error) throw error;
      
      // Update local state directly for responsive UI
      setCartItems(prevItems =>
        prevItems.map(item =>
          item.id === cartItemId ? { ...item, quantity: newQty } : item
        )
      );
    } catch (err: any) {
      console.error('Error updating quantity:', err);
      showAlert('Error', 'Failed to update item quantity.');
    }
  };

  const handleRemoveItem = (cartItemId: string) => {
    showAlert(
      'Remove Item',
      'Are you sure you want to remove this item from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('cart')
                .delete()
                .eq('id', cartItemId);

              if (error) throw error;

              setCartItems(prevItems => prevItems.filter(item => item.id !== cartItemId));
            } catch (err: any) {
              console.error('Error deleting cart item:', err);
              showAlert('Error', 'Failed to remove item from cart.');
            }
          },
        },
      ]
    );
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    
    setIsCheckingOut(true);
    try {
      // 1. Clear cart
      const { error } = await supabase
        .from('cart')
        .delete()
        .eq('user_id', user?.id);

      if (error) throw error;

      showAlert(
        'Order Placed!',
        'Thank you for shopping with Cozi! Your modern furniture order has been processed successfully.',
        [
          {
            text: 'Back to Home',
            onPress: () => {
              setCartItems([]);
              onNavigateToHome();
            },
          },
        ]
      );
    } catch (err: any) {
      console.error('Checkout error:', err);
      showAlert('Checkout Failed', err.message || 'Could not complete the purchase.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => {
      const price = item.furniture_items?.price || 0;
      return sum + price * item.quantity;
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const tax = subtotal * 0.08; // 8% Tax
  const shipping = subtotal > 500 || subtotal === 0 ? 0 : 45.00; // Free shipping over $500
  const grandTotal = subtotal + tax + shipping;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={AppColors.primary} />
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
        <Text style={styles.headerTitle}>Shopping Cart</Text>
        <View style={{ width: 36 }} /> {/* Balance space */}
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyText}>Your cart is empty.</Text>
          <Text style={styles.emptySubtext}>Add some premium items to get started!</Text>
          <TouchableOpacity style={styles.shopNowBtn} onPress={onNavigateToHome}>
            <Text style={styles.shopNowBtnText}>SHOP THE COLLECTION</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.cartCard}>
                <Image
                  source={{ uri: item.furniture_items?.image_url || 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=200' }}
                  style={styles.itemImage}
                />
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.furniture_items?.name || 'Furniture Item'}
                  </Text>
                  
                  <View style={styles.colorRow}>
                    <Text style={styles.colorLabel}>Color: </Text>
                    <View style={[styles.colorDot, { backgroundColor: item.color }]} />
                    <Text style={styles.colorText}>{item.color}</Text>
                  </View>

                  <Text style={styles.itemPrice}>
                    ${Number(item.furniture_items?.price || 0).toFixed(2)}
                  </Text>

                  {/* Quantity and Delete Controls */}
                  <View style={styles.controlsRow}>
                    <View style={styles.qtyWrapper}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateQuantity(item.id, item.quantity, -1)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateQuantity(item.id, item.quantity, 1)}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => handleRemoveItem(item.id)}
                    >
                      <Text style={styles.removeBtnText}>🗑️ Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />

          {/* Pricing Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>${subtotal.toFixed(2)}</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax (8%)</Text>
              <Text style={styles.summaryValue}>${tax.toFixed(2)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping</Text>
              <Text style={styles.summaryValue}>
                {shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}
              </Text>
            </View>
            
            <View style={[styles.summaryRow, styles.dividerRow]}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>${grandTotal.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={handleCheckout}
              disabled={isCheckingOut}
            >
              {isCheckingOut ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.checkoutBtnText}>PLACE ORDER</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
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
  listContainer: {
    padding: 16,
    paddingBottom: 220,
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  itemImage: {
    width: 90,
    height: 90,
    borderRadius: 8,
    backgroundColor: '#F0F0F2',
    resizeMode: 'cover',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  colorLabel: {
    fontSize: AppTypography.sizes.xs,
    color: AppColors.textLightSecondary,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
    borderWidth: 0.5,
    borderColor: '#CCCCCC',
  },
  colorText: {
    fontSize: AppTypography.sizes.xs,
    color: AppColors.textLightSecondary,
    textTransform: 'capitalize',
  },
  itemPrice: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
    marginTop: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  qtyWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: AppColors.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: AppColors.borderLight,
  },
  qtyBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: AppColors.textLight,
  },
  qtyText: {
    marginHorizontal: 10,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
  },
  removeBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: '#FFF0F0',
  },
  removeBtnText: {
    color: AppColors.error,
    fontSize: 11,
    fontWeight: AppTypography.weights.semibold,
  },
  summaryCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    borderTopWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: AppTypography.sizes.sm,
    color: AppColors.textLightSecondary,
  },
  summaryValue: {
    fontSize: AppTypography.sizes.sm,
    color: AppColors.textLight,
    fontWeight: AppTypography.weights.medium,
  },
  dividerRow: {
    borderTopWidth: 1,
    borderColor: AppColors.borderLight,
    paddingTop: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
  },
  totalValue: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
  },
  checkoutBtn: {
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 0.5,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: AppTypography.sizes.lg,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: AppTypography.sizes.sm,
    color: AppColors.textLightSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  shopNowBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
  },
  shopNowBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
    letterSpacing: 0.5,
  },
});
