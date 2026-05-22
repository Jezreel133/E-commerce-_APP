import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { showAlert } from '../../core/utils/alert';

interface AdminInventoryScreenProps {
  onNavigateBack: () => void;
  onNavigateToEditProduct: (id: string) => void;
  onNavigateToAddProduct: () => void;
}

interface FurnitureItem {
  id: string;
  name: string;
  price: number;
  image_url: string;
  is_visible: boolean;
  colors: string[];
}

export const AdminInventoryScreen: React.FC<AdminInventoryScreenProps> = ({
  onNavigateBack,
  onNavigateToEditProduct,
  onNavigateToAddProduct,
}) => {
  const { user } = useAuth();
  const [items, setItems] = useState<FurnitureItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('furniture_items')
        .select('id, name, price, image_url, is_visible, colors')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (err: any) {
      console.error('Error fetching inventory:', err);
      showAlert('Load Error', 'Failed to retrieve database inventory.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleVisibility = async (item: FurnitureItem) => {
    setTogglingId(item.id);
    const newVisibility = !item.is_visible;

    try {
      // 1. Update furniture item
      const { error: updateError } = await supabase
        .from('furniture_items')
        .update({ is_visible: newVisibility })
        .eq('id', item.id);

      if (updateError) throw updateError;

      // 2. Insert admin action log
      const { error: logError } = await supabase
        .from('admin_logs')
        .insert({
          admin_id: user?.id,
          action: 'TOGGLE_VISIBILITY',
          details: {
            furniture_id: item.id,
            name: item.name,
            new_visibility: newVisibility,
          },
        });

      if (logError) console.error('Failed to log admin action:', logError);

      // 3. Update local state
      setItems(prevItems =>
        prevItems.map(i =>
          i.id === item.id ? { ...i, is_visible: newVisibility } : i
        )
      );
    } catch (err: any) {
      console.error('Error toggling visibility:', err);
      showAlert('Update Failed', err.message || 'Could not change item visibility.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteItem = (item: FurnitureItem) => {
    showAlert(
      'Delete Product',
      `Are you sure you want to permanently delete ${item.name}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // 1. Delete item
              const { error: deleteError } = await supabase
                .from('furniture_items')
                .delete()
                .eq('id', item.id);

              if (deleteError) throw deleteError;

              // 2. Log delete action
              await supabase
                .from('admin_logs')
                .insert({
                  admin_id: user?.id,
                  action: 'DELETE_PRODUCT',
                  details: { furniture_id: item.id, name: item.name },
                });

              // 3. Update UI list
              setItems(prevItems => prevItems.filter(i => i.id !== item.id));
              showAlert('Success', 'Product deleted.');
            } catch (err: any) {
              console.error('Delete error:', err);
              showAlert('Error', 'Failed to delete product from database.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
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
        <Text style={styles.headerTitle}>Inventory Manager</Text>
        <TouchableOpacity style={styles.addBtn} onPress={onNavigateToAddProduct}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No inventory products found.</Text>
          <TouchableOpacity style={styles.addBtnEmpty} onPress={onNavigateToAddProduct}>
            <Text style={styles.addBtnEmptyText}>ADD FIRST PRODUCT</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.itemCard}>
              <Image
                source={{ uri: item.image_url || 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=200' }}
                style={styles.itemImage}
              />
              
              <View style={styles.itemInfo}>
                <Text style={[styles.statusBadge, item.is_visible ? styles.statusVisible : styles.statusHidden]}>
                  {item.is_visible ? 'Visible' : 'Hidden'}
                </Text>
                
                <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>

                <Text style={styles.itemPrice}>${Number(item.price).toFixed(2)}</Text>
                
                {item.colors && item.colors.length > 0 && (
                  <View style={styles.colorsRow}>
                    {item.colors.map((color, i) => (
                      <View key={i} style={[styles.colorDot, { backgroundColor: color }]} />
                    ))}
                  </View>
                )}

              </View>

              {/* Actions column on the right side of the card */}
              <View style={styles.actionsColumn}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.toggleBtn]}
                  onPress={() => handleToggleVisibility(item)}
                  disabled={togglingId === item.id}
                >
                  {togglingId === item.id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.toggleBtnText}>
                      {item.is_visible ? '👁️ Hide' : '👁️ Show'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => onNavigateToEditProduct(item.id)}
                >
                  <Text style={styles.editBtnText}>✏️ Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => handleDeleteItem(item)}
                >
                  <Text style={styles.deleteBtnText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.bgDark,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 18,
    backgroundColor: AppColors.cardDark,
    borderBottomWidth: 1,
    borderColor: AppColors.borderDark,
  },
  backBtnHeader: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.borderDark,
  },
  backChevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: AppColors.textDark,
    transform: [{ rotate: '45deg' }],
    marginLeft: 3,
  },
  headerTitle: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.semibold,
    color: AppColors.textDark,
  },
  addBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: AppColors.primary,
    borderRadius: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
  },
  listContainer: {
    padding: 24,
  },
  emptyText: {
    color: AppColors.textDarkSecondary,
    fontSize: AppTypography.sizes.md,
    marginBottom: 20,
  },
  addBtnEmpty: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
  },
  addBtnEmptyText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: AppColors.cardDark,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    ...AppStyles.shadow,
  },
  itemImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#252528',
    resizeMode: 'cover',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: AppTypography.sizes.md,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textDark,
  },
  statusBadge: {
    fontSize: 9,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    textAlign: 'center',
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  statusVisible: {
    backgroundColor: '#1E4A29',
    color: '#AAFFBA',
  },
  statusHidden: {
    backgroundColor: '#4A3E1E',
    color: '#FFE2AA',
  },
  itemPrice: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
    marginTop: 2,
  },
  colorsRow: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#666666',
  },
  actionsColumn: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  actionBtn: {
    width: 84,
    height: 30,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
  },
  toggleBtn: {
    backgroundColor: '#2C2C2E',
    borderWidth: 1,
    borderColor: '#48484A',
  },
  toggleBtnText: {
    color: AppColors.textDark,
    fontSize: 11,
    fontWeight: AppTypography.weights.semibold,
  },
  editBtn: {
    backgroundColor: '#1E40AF',
  },
  editBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: AppTypography.weights.semibold,
  },
  deleteBtn: {
    backgroundColor: '#991B1B',
  },
  deleteBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: AppTypography.weights.semibold,
  },
});
