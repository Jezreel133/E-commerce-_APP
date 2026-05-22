import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, SafeAreaView, FlatList, PanResponder, Animated, Dimensions } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';

interface ImagePlacementScreenProps {
  onNavigateBack: () => void;
}

interface UnifiedItem {
  id: string;
  name: string;
  url: string;
}

const ROOM_BACKGROUNDS = [
  { id: 'living', name: 'Living Room', url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000' },
  { id: 'bedroom', name: 'Minimal Bedroom', url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1000' },
  { id: 'office', name: 'Home Office', url: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1000' },
];

const PRESET_TRANSPARENT_FURNITURE: UnifiedItem[] = [
  { id: 'armchair', name: 'Red Armchair', url: 'https://i.imgur.com/K1LgG7o.png' }, // Transparent armchair
  { id: 'chair', name: 'Kyoto Chair', url: 'https://i.imgur.com/BfMepH1.png' },     // Transparent chair
  { id: 'lamp', name: 'Floor Lamp', url: 'https://i.imgur.com/ZpHW70P.png' },        // Transparent lamp
  { id: 'plant', name: 'Fiddle Leaf Fig', url: 'https://i.imgur.com/vH9Z5g2.png' },   // Transparent plant
];

export const ImagePlacementScreen: React.FC<ImagePlacementScreenProps> = ({ onNavigateBack }) => {
  const [furnitureItems, setFurnitureItems] = useState<UnifiedItem[]>([]);
  const [selectedBackground, setSelectedBackground] = useState(ROOM_BACKGROUNDS[0]);
  const [selectedFurniture, setSelectedFurniture] = useState<string | null>(PRESET_TRANSPARENT_FURNITURE[0].url);
  const [scale, setScale] = useState(1.0);
  const [rotation, setRotation] = useState(0); // in degrees

  // Position animated values
  const pan = useRef(new Animated.ValueXY()).current;

  useEffect(() => {
    fetchFurniture();
  }, []);

  const fetchFurniture = async () => {
    try {
      const { data, error } = await supabase
        .from('furniture_items')
        .select('id, name, image_url')
        .eq('is_visible', true);

      if (error) throw error;
      
      const formattedDbItems = (data || []).map(item => ({
        id: item.id,
        name: item.name,
        url: item.image_url || 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=200',
      }));
      setFurnitureItems(formattedDbItems);
    } catch (err) {
      console.error('Error loading furniture for placement:', err);
    }
  };

  // PanResponder to handle single-touch drag translation
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.setOffset({
          x: (pan.x as any)._value,
          y: (pan.y as any)._value,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false } // Layout changes requires false here
      ),
      onPanResponderRelease: () => {
        pan.flattenOffset();
      },
    })
  ).current;

  const resetPlacement = () => {
    pan.setValue({ x: 0, y: 0 });
    setScale(1.0);
    setRotation(0);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtnHeader} onPress={onNavigateBack}>
          <View style={styles.backChevron} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Interactive Room Planner</Text>
        <TouchableOpacity style={styles.resetBtn} onPress={resetPlacement}>
          <Text style={styles.resetBtnText}>Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Canvas Workspace */}
      <View style={styles.canvasContainer}>
        {/* Room Background */}
        <Image source={{ uri: selectedBackground.url }} style={styles.backgroundImage} />

        {/* Floating Interactive Furniture Item */}
        {selectedFurniture && (
          <Animated.View
            style={[
              styles.draggableWrapper,
              {
                transform: [
                  { translateX: pan.x },
                  { translateY: pan.y },
                  { scale: scale },
                  { rotate: `${rotation}deg` },
                ],
              },
            ]}
            {...panResponder.panHandlers}
          >
            <Image source={{ uri: selectedFurniture }} style={styles.furnitureImage} />
          </Animated.View>
        )}

        <View style={styles.instructionBanner}>
          <Text style={styles.instructionText}>
            👆 Drag the item to place. Use sliders below to scale & rotate.
          </Text>
        </View>
      </View>

      {/* Control Panel */}
      <View style={styles.controlPanel}>
        {/* 1. Room Background Selector */}
        <Text style={styles.sectionTitle}>1. Select Room Template</Text>
        <View style={styles.templateList}>
          {ROOM_BACKGROUNDS.map((room) => {
            const isSelected = selectedBackground.id === room.id;
            return (
              <TouchableOpacity
                key={room.id}
                style={[styles.templateBtn, isSelected && styles.templateBtnActive]}
                onPress={() => setSelectedBackground(room)}
              >
                <Text style={[styles.templateBtnText, isSelected && styles.templateBtnTextActive]}>
                  {room.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2. Furniture Select Carousel */}
        <Text style={styles.sectionTitle}>2. Choose Furniture Item</Text>
        <View style={{ height: 75, marginBottom: 12 }}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[...PRESET_TRANSPARENT_FURNITURE, ...furnitureItems]}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.furnitureCarousel}
            renderItem={({ item }) => {
              const isSelected = selectedFurniture === item.url;
              return (
                <TouchableOpacity
                  style={[styles.furnitureThumb, isSelected && styles.furnitureThumbActive]}
                  onPress={() => setSelectedFurniture(item.url)}
                >
                  <Image source={{ uri: item.url }} style={styles.thumbImage} />
                  <Text style={styles.thumbText} numberOfLines={1}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* 3. Slider Controls for scale and rotation */}
        <Text style={styles.sectionTitle}>3. Scale & Rotate</Text>
        <View style={styles.sliderRow}>
          <Text style={styles.sliderLabel}>Size ({scale.toFixed(1)}x)</Text>
          <View style={styles.sliderWrapper}>
            <TouchableOpacity onPress={() => setScale(Math.max(0.5, scale - 0.1))} style={styles.stepperBtn}>
              <Text style={styles.stepperText}>-</Text>
            </TouchableOpacity>
            
            {/* Direct Slider representation using absolute UI bars to remain cross-platform */}
            <View style={styles.trackContainer}>
              <TouchableOpacity
                style={styles.touchArea}
                onPress={(e) => {
                  // Approximate click location inside a 120 width track
                  const clickX = e.nativeEvent.locationX;
                  const ratio = clickX / 120;
                  const newScale = 0.5 + ratio * 2.0; // range [0.5, 2.5]
                  setScale(Math.max(0.5, Math.min(2.5, newScale)));
                }}
              >
                <View style={styles.trackLine} />
                <View style={[styles.trackThumb, { left: `${((scale - 0.5) / 2.0) * 100}%` }]} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setScale(Math.min(2.5, scale + 0.1))} style={styles.stepperBtn}>
              <Text style={styles.stepperText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sliderRow}>
          <Text style={styles.sliderLabel}>Rotation ({rotation}°)</Text>
          <View style={styles.sliderWrapper}>
            <TouchableOpacity onPress={() => setRotation((rotation - 15 + 360) % 360)} style={styles.stepperBtn}>
              <Text style={styles.stepperText}>↺</Text>
            </TouchableOpacity>

            <View style={styles.trackContainer}>
              <TouchableOpacity
                style={styles.touchArea}
                onPress={(e) => {
                  const clickX = e.nativeEvent.locationX;
                  const ratio = clickX / 120;
                  const newRot = Math.round(ratio * 360); // range [0, 360]
                  setRotation(Math.max(0, Math.min(360, newRot)));
                }}
              >
                <View style={styles.trackLine} />
                <View style={[styles.trackThumb, { left: `${(rotation / 360) * 100}%` }]} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setRotation((rotation + 15) % 360)} style={styles.stepperBtn}>
              <Text style={styles.stepperText}>↻</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: AppColors.borderLight,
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
  resetBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: AppColors.bgLight,
    borderRadius: 6,
  },
  resetBtnText: {
    color: AppColors.textLight,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.semibold,
  },
  canvasContainer: {
    flex: 1.1,
    backgroundColor: '#000000',
    position: 'relative',
    overflow: 'hidden',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.85,
  },
  draggableWrapper: {
    position: 'absolute',
    left: '30%',
    top: '30%',
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  furnitureImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  instructionBanner: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
  },
  instructionText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  controlPanel: {
    flex: 0.9,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: AppColors.borderLight,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textLightSecondary,
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  templateList: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  templateBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: AppColors.bgLight,
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
  },
  templateBtnActive: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  templateBtnText: {
    fontSize: 12,
    fontWeight: AppTypography.weights.semibold,
    color: AppColors.textLight,
  },
  templateBtnTextActive: {
    color: '#FFFFFF',
  },
  furnitureCarousel: {
    paddingHorizontal: 4,
  },
  furnitureThumb: {
    width: 65,
    height: 70,
    backgroundColor: AppColors.bgLight,
    borderWidth: 1,
    borderColor: AppColors.borderLight,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    padding: 4,
  },
  furnitureThumbActive: {
    borderColor: AppColors.primary,
    borderWidth: 2,
  },
  thumbImage: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  thumbText: {
    fontSize: 8,
    color: AppColors.textLight,
    marginTop: 4,
    textAlign: 'center',
    width: '100%',
  },
  sliderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sliderLabel: {
    fontSize: AppTypography.sizes.sm,
    color: AppColors.textLight,
    width: '35%',
  },
  sliderWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '65%',
    justifyContent: 'flex-end',
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: AppColors.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AppColors.borderLight,
  },
  stepperText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: AppColors.textLight,
  },
  trackContainer: {
    width: 120,
    height: 32,
    marginHorizontal: 8,
    justifyContent: 'center',
  },
  touchArea: {
    width: '100%',
    height: 20,
    justifyContent: 'center',
    position: 'relative',
  },
  trackLine: {
    height: 4,
    backgroundColor: AppColors.borderLight,
    borderRadius: 2,
    width: '100%',
  },
  trackThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: AppColors.primary,
    top: 3,
    marginLeft: -7,
  },
});
