import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator, KeyboardAvoidingView, ScrollView, Platform, Switch } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { Validators } from '../../core/utils/validators';
import { showAlert } from '../../core/utils/alert';

interface AddEditFurnitureScreenProps {
  productId?: string | null; // If null, we are in "Add" mode. If set, we are in "Edit" mode.
  onNavigateBack: () => void;
  onSaveSuccess: () => void;
}

interface Category {
  id: string;
  name: string;
}

export const AddEditFurnitureScreen: React.FC<AddEditFurnitureScreenProps> = ({
  productId,
  onNavigateBack,
  onSaveSuccess,
}) => {
  const { user } = useAuth();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [colorsCsv, setColorsCsv] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
      
      // If we have categories and are in "Add" mode, set the first category by default
      if (data && data.length > 0 && !productId) {
        setCategoryId(data[0].id);
      }

      // If we are editing, load the product details next
      if (productId) {
        await fetchProductDetails();
      }
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  };

  const fetchProductDetails = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('furniture_items')
        .select('*')
        .eq('id', productId)
        .single();

      if (error) throw error;
      
      if (data) {
        setName(data.name || '');
        setPrice(String(data.price || ''));
        setDescription(data.description || '');
        setCategoryId(data.category_id || '');
        setImageUrl(data.image_url || '');
        setColorsCsv((data.colors || []).join(', '));
        setIsVisible(data.is_visible);
      }
    } catch (err: any) {
      console.error('Error loading product details:', err);
      showAlert('Load Error', 'Failed to retrieve item specifications.', [
        { text: 'OK', onPress: onNavigateBack }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    const sName = Validators.sanitizeInput(name);
    // Clean price string by removing currency symbols and commas
    const cleanPrice = price.trim().replace(/[$,]/g, '');
    const sPriceStr = Validators.sanitizeInput(cleanPrice);
    const sDescription = Validators.sanitizeInput(description);
    const sImageUrl = Validators.sanitizeInput(imageUrl);
    const sColorsCsv = Validators.sanitizeInput(colorsCsv);

    if (!sName || !sPriceStr || !categoryId) {
      const missing = [];
      if (!sName) missing.push('Name');
      if (!sPriceStr) missing.push('Price');
      if (!categoryId) missing.push('Category');
      showAlert('Validation Error', `Name, Price, and Category are required. Missing: ${missing.join(', ')}.`);
      return;
    }

    const numericPrice = parseFloat(sPriceStr);
    if (isNaN(numericPrice) || numericPrice < 0) {
      showAlert('Validation Error', 'Please enter a valid positive number for price.');
      return;
    }

    // Process colors: trim whitespace and filter out empty strings
    const colorsArray = sColorsCsv
      .split(',')
      .map(c => c.trim())
      .filter(c => c.length > 0);

    setIsSaving(true);
    try {
      const productPayload = {
        name: sName,
        price: numericPrice,
        description: sDescription,
        category_id: categoryId,
        image_url: sImageUrl,
        colors: colorsArray,
        is_visible: isVisible,
      };

      if (productId) {
        // Edit Mode
        const { error: updateError } = await supabase
          .from('furniture_items')
          .update(productPayload)
          .eq('id', productId);

        if (updateError) throw updateError;

        // Log edit action
        await supabase
          .from('admin_logs')
          .insert({
            admin_id: user?.id,
            action: 'UPDATE_PRODUCT',
            details: { furniture_id: productId, name: sName },
          });

        showAlert('Success', 'Product updated successfully.', [
          { text: 'OK', onPress: onSaveSuccess }
        ]);
      } else {
        // Add Mode
        const { data: newProd, error: insertError } = await supabase
          .from('furniture_items')
          .insert(productPayload)
          .select('id')
          .single();

        if (insertError) throw insertError;

        // Log insert action
        await supabase
          .from('admin_logs')
          .insert({
            admin_id: user?.id,
            action: 'ADD_PRODUCT',
            details: { furniture_id: newProd?.id, name: sName },
          });

        showAlert('Success', 'Product created successfully.', [
          { text: 'OK', onPress: onSaveSuccess }
        ]);
      }
    } catch (err: any) {
      console.error('Error saving product:', err);
      showAlert('Save Failed', err.message || 'Could not commit item changes.');
    } finally {
      setIsSaving(false);
    }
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
        <Text style={styles.headerTitle}>
          {productId ? 'Modify Product Specifications' : 'Insert Catalog Product'}
        </Text>
        <View style={{ width: 36 }} /> {/* Balance space */}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.formCard}>
            
            {/* Name */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>FURNITURE NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="E.g., Kyoto Lounge Chair"
                placeholderTextColor={AppColors.textDarkSecondary}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Price */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PRICE (USD)</Text>
              <TextInput
                style={styles.input}
                placeholder="E.g., 299.99"
                placeholderTextColor={AppColors.textDarkSecondary}
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
              />
            </View>

            {/* Category Dropdown representation */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>CATEGORY</Text>
              <View style={styles.categoriesContainer}>
                {categories.map((cat) => {
                  const isSelected = categoryId === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.categoryOption, isSelected && styles.categoryOptionActive]}
                      onPress={() => setCategoryId(cat.id)}
                    >
                      <Text style={[styles.categoryOptionText, isSelected && styles.categoryOptionTextActive]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Image URL */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>IMAGE URL</Text>
              <TextInput
                style={styles.input}
                placeholder="E.g., https://example.com/item.jpg"
                placeholderTextColor={AppColors.textDarkSecondary}
                value={imageUrl}
                onChangeText={setImageUrl}
                autoCapitalize="none"
              />
            </View>

            {/* Colors CSV */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>COLOR OPTIONS (COMMA-SEPARATED HEX/NAMES)</Text>
              <TextInput
                style={styles.input}
                placeholder="E.g., #D80016, #1C1C1E, #E5E5EA, #E0B034"
                placeholderTextColor={AppColors.textDarkSecondary}
                value={colorsCsv}
                onChangeText={setColorsCsv}
                autoCapitalize="none"
              />
              <Text style={styles.hintText}>Provide color values separated by commas.</Text>
            </View>

            {/* Description */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>DESCRIPTION</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Product description detailing dimensions, materials, styling details..."
                placeholderTextColor={AppColors.textDarkSecondary}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
              />
            </View>

            {/* Visibility Toggle Switch */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.switchLabel}>VISIBLE IN CUSTOMER CATALOG</Text>
                <Text style={styles.hintText}>If turned off, users will not see this item in the app storefront.</Text>
              </View>
              <Switch
                trackColor={{ false: '#3A3A3C', true: AppColors.primary }}
                thumbColor={isVisible ? '#FFFFFF' : '#8E8E93'}
                value={isVisible}
                onValueChange={setIsVisible}
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {productId ? 'UPDATE PRODUCT' : 'CREATE PRODUCT'}
                </Text>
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
    backgroundColor: AppColors.bgDark,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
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
  scrollContainer: {
    padding: 24,
  },
  formCard: {
    backgroundColor: AppColors.cardDark,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    ...AppStyles.shadow,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: AppTypography.weights.bold,
    letterSpacing: 1,
    color: AppColors.textDarkSecondary,
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    borderRadius: 8,
    paddingHorizontal: 16,
    color: AppColors.textDark,
    fontSize: AppTypography.sizes.md,
    backgroundColor: '#1E1E21',
  },
  textArea: {
    height: 100,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  categoryOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#1E1E21',
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
  },
  categoryOptionActive: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  categoryOptionText: {
    fontSize: 12,
    color: AppColors.textDarkSecondary,
    fontWeight: AppTypography.weights.medium,
  },
  categoryOptionTextActive: {
    color: '#FFFFFF',
  },
  hintText: {
    fontSize: 10,
    color: AppColors.textDarkSecondary,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    borderTopWidth: 1,
    borderColor: AppColors.borderDark,
    paddingTop: 16,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textDark,
  },
  saveBtn: {
    height: 50,
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.md,
    letterSpacing: 0.5,
  },
});
