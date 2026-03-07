import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme } from '../../constants/theme';

interface MoodFiltersProps {
  moodFilter: 'Fast/High-Energy' | 'Slow/Intimate' | '';
  onMoodFilterChange: (filter: 'Fast/High-Energy' | 'Slow/Intimate' | '') => void;
}

export const MoodFilters: React.FC<MoodFiltersProps> = ({
  moodFilter,
  onMoodFilterChange,
}) => {
  return (
    <View style={styles.moodFilterContainer}>
      <TouchableOpacity
        style={[
          styles.moodFilterButton,
          moodFilter === 'Fast/High-Energy' && styles.moodFilterButtonActive
        ]}
        onPress={() => onMoodFilterChange(moodFilter === 'Fast/High-Energy' ? '' : 'Fast/High-Energy')}
      >
        <Ionicons 
          name="flash" 
          size={18} 
          color={moodFilter === 'Fast/High-Energy' ? '#fff' : QuadrangularTheme.text.secondary} 
        />
        <Text style={[
          styles.moodFilterText,
          moodFilter === 'Fast/High-Energy' && styles.moodFilterTextActive
        ]}>
          Rápidas
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[
          styles.moodFilterButton,
          moodFilter === 'Slow/Intimate' && styles.moodFilterButtonActive
        ]}
        onPress={() => onMoodFilterChange(moodFilter === 'Slow/Intimate' ? '' : 'Slow/Intimate')}
      >
        <Ionicons 
          name="heart" 
          size={18} 
          color={moodFilter === 'Slow/Intimate' ? '#fff' : QuadrangularTheme.text.secondary} 
        />
        <Text style={[
          styles.moodFilterText,
          moodFilter === 'Slow/Intimate' && styles.moodFilterTextActive
        ]}>
          Lentas
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  moodFilterContainer: {
    flexDirection: 'row',
    margin: 12,
    marginBottom: 8,
    gap: 8,
  },
  moodFilterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  moodFilterButtonActive: {
    backgroundColor: QuadrangularTheme.purple,
  },
  moodFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  moodFilterTextActive: {
    color: '#fff',
  },
});
