import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';

interface HomeScreenProps {
  onNavigateToProduct: (id: string) => void;
  onNavigateToCart: () => void;
  onNavigateToProfile: () => void;
  onNavigateToPlacement: () => void;
}

interface Category {
  id: string;
  name: string;
  image_url: string;
}

interface FurnitureItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category_id: string;
  image_url: string;
  is_visible: boolean;
  colors: string[];
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToProduct,
  onNavigateToCart,
  onNavigateToProfile,
  onNavigateToPlacement,
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [furnitureItems, setFurnitureItems] = useState<FurnitureItem[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const { logout, user } = useAuth();

  useEffect(() => {
    fetchInitialData();
    subscribeToFurnitureChanges();
    fetchCartCount();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch Categories
      const { data: catData, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (catError) throw catError;
      setCategories(catData || []);

      // 2. Fetch Furniture Items
      await fetchFurnitureItems();
    } catch (err) {
      console.error('Error fetching initial data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFurnitureItems = async () => {
    try {
      let query = supabase
        .from('furniture_items')
        .select('*')
        .eq('is_visible', true);

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory);
      }

      if (searchQuery.trim() !== '') {
        query = query.ilike('name', `%${searchQuery.trim()}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      setFurnitureItems(data || []);
    } catch (err) {
      console.error('Error fetching furniture:', err);
    }
  };

  useEffect(() => {
    fetchFurnitureItems();
  }, [selectedCategory, searchQuery]);

  const subscribeToFurnitureChanges = () => {
    const channel = supabase
      .channel('furniture-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'furniture_items' },
        () => {
          fetchFurnitureItems();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const fetchCartCount = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('cart')
        .select('quantity')
        .eq('user_id', user.id);

      if (error) throw error;

      const total = (data || []).reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(total);
    } catch (err) {
      console.error('Error fetching cart count:', err);
    }
  };

  // Re-fetch cart count occasionally or when navigating/focusing
  useEffect(() => {
    const interval = setInterval(fetchCartCount, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const handleCategorySelect = (categoryId: string | null) => {
    setSelectedCategory(categoryId === selectedCategory ? null : categoryId);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome to</Text>
          <Text style={styles.brandText}>COZI FURNITURE</Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconButton} onPress={onNavigateToPlacement}>
            <View style={styles.badgeContainer}>
              <Text style={styles.arBadge}>AR</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconButton} onPress={onNavigateToCart}>
            <View style={styles.cartIconWrapper}>
              <Text style={styles.iconText}>🛒</Text>
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconButton} onPress={onNavigateToProfile}>
            <Text style={styles.iconText}>👤</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search stylish furniture..."
          placeholderTextColor={AppColors.textLightSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Categories Bar */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Categories</Text>
      </View>
      <View style={{ height: 48, marginBottom: 16 }}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ id: 'all', name: 'All' }, ...categories]}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.categoriesList}
          renderItem={({ item }) => {
            const isAll = item.id === 'all';
            const isSelected = isAll ? selectedCategory === null : selectedCategory === item.id;
            return (
              <TouchableOpacity
                style={[styles.categoryTab, isSelected && styles.categoryTabActive]}
                onPress={() => handleCategorySelect(isAll ? null : item.id)}
              >
                <Text style={[styles.categoryTabText, isSelected && styles.categoryTabTextActive]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Product Grid */}
      <Text style={styles.sectionTitleBody}>Popular Collection</Text>
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={AppColors.primary} />
        </View>
      ) : furnitureItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No furniture items available.</Text>
        </View>
      ) : (
        <FlatList
          data={furnitureItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => onNavigateToProduct(item.id)}>
              <Image source={{ uri: item.image_url || 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=400' }} style={styles.cardImage} />
              <View style={styles.cardContent}>
                <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cardPrice}>${Number(item.price).toFixed(2)}</Text>
                {item.colors && item.colors.length > 0 && (
                  <View style={styles.colorIndicatorRow}>
                    {item.colors.map((color, i) => (
                      <View key={i} style={[styles.colorDot, { backgroundColor: color }]} />
                    ))}
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  welcomeText: {
    fontSize: AppTypography.sizes.xs,
    color: AppColors.textLightSecondary,
    fontWeight: AppTypography.weights.bold,
    letterSpacing: 0.5,
  },
  brandText: {
    fontSize: AppTypography.sizes.lg,
    color: AppColors.primary,
    fontWeight: AppTypography.weights.bold,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    ...AppStyles.shadow,
  },
  badgeContainer: {
    backgroundColor: AppColors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  arBadge: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: AppTypography.weights.bold,
  },
  cartIconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: AppColors.primary,
    borderRadius: 9,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: 'bold',
  },
  iconText: {
    fontSize: 18,
  },
  logoutButton: {
    marginLeft: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#FFE5E7',
  },
  logoutText: {
    color: AppColors.primary,
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginVertical: 12,
  },
  searchInput: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: AppTypography.sizes.md,
    color: AppColors.textLight,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
  },
  sectionTitleBody: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  categoriesList: {
    paddingHorizontal: 12,
  },
  categoryTab: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    marginHorizontal: 4,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTabActive: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  categoryTabText: {
    color: AppColors.textLight,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.semibold,
  },
  categoryTabTextActive: {
    color: '#FFFFFF',
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    color: AppColors.textLightSecondary,
    fontSize: AppTypography.sizes.md,
  },
  gridContainer: {
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  gridRow: {
    justifyContent: 'space-between',
  },
  card: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    marginHorizontal: '1.5%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    ...AppStyles.shadow,
  },
  cardImage: {
    width: '100%',
    height: 130,
    backgroundColor: '#F0F0F2',
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 12,
  },
  cardName: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLight,
    marginBottom: 4,
  },
  cardPrice: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
    marginBottom: 6,
  },
  colorIndicatorRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 4,
    borderWidth: 0.5,
    borderColor: '#CCCCCC',
  },
});
